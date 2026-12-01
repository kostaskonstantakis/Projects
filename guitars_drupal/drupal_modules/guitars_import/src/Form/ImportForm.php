<?php

namespace Drupal\guitars_import\Form;

use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\guitars_import\Service\GuitarImporter;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Provides a CSRF-protected form for importing guitar data.
 */
class ImportForm extends FormBase {

  /**
   * Constructs the form.
   */
  public function __construct(
    protected GuitarImporter $guitarImporter,
  ) {}

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container): static {
    return new static($container->get('guitars_import.importer'));
  }

  /**
   * {@inheritdoc}
   */
  public function getFormId(): string {
    return 'guitars_import_form';
  }

  /**
   * {@inheritdoc}
   */
  public function buildForm(array $form, FormStateInterface $form_state): array {
    $form['description'] = [
      '#type' => 'item',
      '#markup' => $this->t('Import or update the guitar collection from the bundled data file. Existing guitar records are matched by title.'),
    ];
    $form['actions'] = ['#type' => 'actions'];
    $form['actions']['submit'] = [
      '#type' => 'submit',
      '#value' => $this->t('Import guitars'),
      '#button_type' => 'primary',
    ];
    return $form;
  }

  /**
   * {@inheritdoc}
   */
  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $result = $this->guitarImporter->import();
    if ($result['created'] > 0 || $result['updated'] > 0 || !$result['errors']) {
      $this->messenger()->addStatus($this->t('Imported @created guitars and updated @updated existing guitars.', [
        '@created' => $result['created'],
        '@updated' => $result['updated'],
      ]));
    }
    foreach ($result['errors'] as $error) {
      if ($result['created'] === 0 && $result['updated'] === 0) {
        $this->messenger()->addError($error);
      }
      else {
        $this->messenger()->addWarning($error);
      }
    }
    $form_state->setRedirect('guitars_import.import');
  }

}
