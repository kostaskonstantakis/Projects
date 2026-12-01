<?php

namespace Drupal\guitars_import\Service;

use Drupal\Core\Extension\ModuleExtensionList;
use Drupal\Core\Extension\ThemeExtensionList;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\File\FileSystemInterface;
use Drupal\Core\StringTranslation\StringTranslationTrait;
use Drupal\Core\StringTranslation\TranslationInterface;
use Drupal\file\FileRepositoryInterface;
use JsonException;

/**
 * Imports the bundled guitar collection into Drupal content entities.
 */
class GuitarImporter {

  use StringTranslationTrait;

  /**
   * Constructs the importer.
   */
  public function __construct(
    protected ModuleExtensionList $moduleList,
    protected ThemeExtensionList $themeList,
    protected EntityTypeManagerInterface $entityTypeManager,
    protected FileSystemInterface $fileSystem,
    protected FileRepositoryInterface $fileRepository,
    TranslationInterface $string_translation,
  ) {
    $this->stringTranslation = $string_translation;
  }

  /**
   * Imports or updates the guitar records and their images.
   *
   * @return array{created: int, updated: int, errors: array}
   *   The number of saved records and any per-record errors.
   */
  public function import(): array {
    $module_path = DRUPAL_ROOT . '/' . $this->moduleList->getPath('guitars_import');
    $json_path = $module_path . '/data/guitars.json';
    if (!is_readable($json_path)) {
      return ['created' => 0, 'updated' => 0, 'errors' => [$this->t('The guitar data file is not readable.')]];
    }

    $json_data = file_get_contents($json_path);
    if ($json_data === FALSE) {
      return ['created' => 0, 'updated' => 0, 'errors' => [$this->t('The guitar data file could not be read.')]];
    }

    try {
      $guitars = json_decode($json_data, TRUE, 512, JSON_THROW_ON_ERROR);
    }
    catch (JsonException) {
      return ['created' => 0, 'updated' => 0, 'errors' => [$this->t('The guitar data file contains invalid JSON.')]];
    }

    if (!is_array($guitars)) {
      return ['created' => 0, 'updated' => 0, 'errors' => [$this->t('The guitar data file must contain a list of guitars.')]];
    }

    $theme_path = DRUPAL_ROOT . '/' . $this->themeList->getPath('guitars_theme');
    $destination_directory = 'public://guitars';
    if (!$this->fileSystem->prepareDirectory($destination_directory, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS)) {
      return ['created' => 0, 'updated' => 0, 'errors' => [$this->t('The public guitars directory could not be created.')]];
    }

    $created = 0;
    $updated = 0;
    $errors = [];
    $storage = $this->entityTypeManager->getStorage('node');
    $allowed_types = [
      'electric',
      'electric 7string',
      'electric signature',
      'bass',
      'acoustic',
      'electric baritone',
      'ukulele',
    ];

    foreach ($guitars as $item) {
      if (!is_array($item) || empty($item['title']) || !isset($item['index'])) {
        $errors[] = $this->t('Skipped a record with a missing title or display order.');
        continue;
      }

      $index = filter_var($item['index'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]);
      if ($index === FALSE) {
        $errors[] = $this->t('Skipped a record with an invalid display order.');
        continue;
      }

      $type = $item['type'] ?? 'electric';
      $status = $item['status'] ?? 'current';
      if (!in_array($type, $allowed_types, TRUE) || !in_array($status, ['current', 'old'], TRUE)) {
        $errors[] = $this->t('Skipped "@title" because its instrument type or collection status is invalid.', [
          '@title' => $item['title'],
        ]);
        continue;
      }

      $nids = $storage->getQuery()
        ->condition('type', 'guitar')
        ->condition('title', $item['title'])
        ->accessCheck(FALSE)
        ->range(0, 1)
        ->execute();
      $node = $nids ? $storage->load(reset($nids)) : $storage->create(['type' => 'guitar']);
      $is_new = $node->isNew();

      $node->setTitle($item['title']);
      $node->set('body', [
        'value' => $item['description'] ?? '',
        'format' => 'plain_text',
      ]);
      $node->set('field_type', $type);
      $node->set('field_status', $status);
      $node->set('field_guitar_index', $index);
      $node->setPublished();

      if (!empty($item['img'])) {
        $filename = basename($item['img']);
        $source_path = $theme_path . '/css/media/' . $filename;
        if (dirname($item['img']) !== 'css/media' || !is_file($source_path)) {
          $errors[] = $this->t('Image file not found for "@title": @file', [
            '@title' => $item['title'],
            '@file' => $filename,
          ]);
        }
        else {
          $file_data = file_get_contents($source_path);
          if ($file_data === FALSE) {
            $errors[] = $this->t('Image file could not be read for "@title": @file', [
              '@title' => $item['title'],
              '@file' => $filename,
            ]);
          }
          else {
            $destination = $destination_directory . '/' . $filename;
            $existing_files = $this->entityTypeManager->getStorage('file')->loadByProperties(['uri' => $destination]);
            $file = $existing_files
              ? reset($existing_files)
              : $this->fileRepository->writeData($file_data, $destination, FileSystemInterface::EXISTS_REPLACE);
            if ($existing_files && !$this->fileSystem->copy($source_path, $destination, FileSystemInterface::EXISTS_REPLACE)) {
              $errors[] = $this->t('The image could not be updated for "@title".', ['@title' => $item['title']]);
            }
            $file->setPermanent();
            $file->save();
            $node->set('field_image', [
              'target_id' => $file->id(),
              'alt' => $item['alt'] ?? $item['title'],
              'title' => $item['title'],
            ]);
          }
        }
      }

      $node->save();
      $is_new ? $created++ : $updated++;
    }

    return ['created' => $created, 'updated' => $updated, 'errors' => $errors];
  }

}
