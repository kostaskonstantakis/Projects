(function (Drupal) {
  'use strict';

  Drupal.behaviors.guitarsTheme = {
    attach: function (context) {
      if (context !== document) {
        return;
      }

      const gallery = document.getElementById('guitars-section');
      const translations = window.translations;
      if (!gallery || !translations || gallery.dataset.initialized) {
        return;
      }
      gallery.dataset.initialized = 'true';

      const cards = Array.from(gallery.querySelectorAll('.guitar-section'));
      const languageFilter = document.getElementById('language-filter');
      const searchInput = document.getElementById('search-filter');
      const sortFilter = document.getElementById('sort-filter');
      const orientationFilter = document.getElementById('orientation-filter');
      const collectionFilter = document.getElementById('collection-filter');
      const typeFilter = document.getElementById('type-filter');
      const resultsStatus = document.getElementById('results-status');
      const slideshowCounter = document.getElementById('slideshow-counter');
      const lightbox = document.getElementById('lightbox');
      const lightboxImage = lightbox.querySelector('.lightbox__img');
      const lightboxCaption = lightbox.querySelector('.lightbox__caption');
      const lightboxClose = lightbox.querySelector('.lightbox__close');
      let currentLanguage = 'en';
      let previousFocus = null;
      let splide = null;

      function updateAgeAndYear() {
        const today = new Date();
        const birthDate = new Date(1995, 1, 26);
        let age = today.getFullYear() - birthDate.getFullYear();
        if (today.getMonth() < birthDate.getMonth() ||
          (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())) {
          age--;
        }
        const ageElement = document.getElementById('age');
        const yearElement = document.getElementById('year');
        if (ageElement) {
          ageElement.textContent = age;
        }
        if (yearElement) {
          yearElement.textContent = today.getFullYear();
        }
      }

      function updateLanguage() {
        currentLanguage = translations[languageFilter.value] ? languageFilter.value : 'en';
        const translation = translations[currentLanguage];
        window.currentLanguage = currentLanguage;
        document.documentElement.lang = currentLanguage;
        document.title = translation.page_title;
        const socialTitle = document.getElementById('og-title');
        const socialDescription = document.getElementById('og-description');
        if (socialTitle) {
          socialTitle.content = translation.page_title;
        }
        if (socialDescription) {
          socialDescription.content = translation.synopsis.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '');
        }

        const header = document.getElementById('page-header-text');
        const synopsis = document.querySelector('.synopsis');
        const footerText = document.getElementById('footer-text');
        const disclaimer = document.querySelector('.disclaimer');
        const languageLabel = document.querySelector('label[for="language-filter"]');
        const searchLabel = document.querySelector('label[for="search-filter"]');
        const galleryHeading = document.getElementById('gallery-heading');
        const socialNav = document.querySelector('.footer-links');
        const descriptionMeta = document.getElementById('page-description');
        const skipLink = document.querySelector('a[href="#main-content"]');
        const languageDescription = document.getElementById('language-desc');
        const orientationDescription = document.getElementById('orientation-desc');
        if (header) {
          header.textContent = translation.header_text;
        }
        if (synopsis) {
          synopsis.innerHTML = translation.synopsis;
        }
        if (footerText) {
          footerText.innerHTML = translation.footer_text;
        }
        if (disclaimer) {
          disclaimer.innerHTML = '<strong><i>' + translation.disclaimer + '</i></strong>';
        }
        if (languageLabel) {
          languageLabel.innerHTML = '<strong>' + translation.language_label + '</strong>';
        }
        if (searchLabel) {
          searchLabel.textContent = translation.search_label;
        }
        searchInput.setAttribute('aria-label', translation.search_aria_label);
        galleryHeading.textContent = translation.gallery_heading;
        gallery.setAttribute('aria-label', translation.gallery_label);
        socialNav.setAttribute('aria-label', translation.social_label);
        lightbox.setAttribute('aria-label', translation.lightbox_label);
        lightboxClose.setAttribute('aria-label', translation.close_label);
        descriptionMeta.content = translation.synopsis.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '');
        skipLink.textContent = translation.skip_link;
        languageDescription.textContent = translation.language_description;
        orientationDescription.textContent = translation.orientation_description;
        darkModeToggle.setAttribute('aria-label', isDark
          ? translation.dark_mode_light_label
          : translation.dark_mode_dark_label);

        const labelTranslations = [
          ['orientation-filter', translation.orientation_label],
          ['type-filter', translation.type_label],
          ['collection-filter', translation.collection_label],
          ['sort-filter', translation.sort_label],
        ];
        labelTranslations.forEach(function (item) {
          const label = document.querySelector('label[for="' + item[0] + '"]');
          if (label) {
            label.innerHTML = '<strong>' + item[1] + '</strong>';
          }
        });

        const optionTranslations = [
          ['orientation-filter', translation.orientation_options],
          ['type-filter', translation.type_options],
          ['collection-filter', translation.collection_options],
          ['sort-filter', translation.sort_options],
        ];
        optionTranslations.forEach(function (item) {
          const select = document.getElementById(item[0]);
          if (!select) {
            return;
          }
          Array.from(select.options).forEach(function (option) {
            if (item[1][option.value]) {
              option.textContent = item[1][option.value];
            }
          });
        });

        if (collectionFilter) {
          collectionFilter.setAttribute('aria-label', translation.collection_aria_label);
        }
        sortFilter.setAttribute('aria-label', translation.sort_aria_label);
        typeFilter.setAttribute('aria-label', translation.type_aria_label);
        if (searchInput) {
          searchInput.placeholder = translation.search_placeholder;
        }
        cards.forEach(function (card) {
          const index = Number(card.dataset.index);
          const guitar = translation.guitars[index];
          if (!guitar) {
            return;
          }
          card.dataset.description = guitar.description;
          card.setAttribute('aria-label', guitar.description);
          const image = card.querySelector('img');
          if (image) {
            image.alt = guitar.alt;
          }
        });

        updateAgeAndYear();
        applyFiltersAndSort();
        document.dispatchEvent(new CustomEvent('guitars:language-change', {
          detail: { language: currentLanguage },
        }));
      }

      function sortedCards() {
        const sort = sortFilter.value;
        return cards.slice().sort(function (first, second) {
          if (sort === 'newest') {
            return Number(second.dataset.order) - Number(first.dataset.order);
          }
          if (sort === 'type') {
            return first.dataset.type.localeCompare(second.dataset.type);
          }
          if (sort === 'name') {
            return first.dataset.description.localeCompare(second.dataset.description, currentLanguage);
          }
          return Number(first.dataset.order) - Number(second.dataset.order);
        });
      }

      function destroySlideshow() {
        if (splide) {
          splide.destroy();
          splide = null;
        }
      }

      function restoreCards() {
        destroySlideshow();
        gallery.classList.remove('splide');
        gallery.innerHTML = '';
        sortedCards().forEach(function (card) {
          gallery.appendChild(card);
        });
      }

      function updateSlideCounter(current, total) {
        if (total > 0) {
          slideshowCounter.textContent = (current + 1) + ' / ' + total;
        }
      }

      function buildSlideshow(visibleCards) {
        destroySlideshow();
        gallery.innerHTML = '';
        gallery.classList.add('splide');

        const track = document.createElement('div');
        track.className = 'splide__track';
        const list = document.createElement('ul');
        list.className = 'splide__list';

        visibleCards.forEach(function (card) {
          const slide = document.createElement('li');
          slide.className = 'splide__slide';
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'splide-lightbox-trigger';
          button.setAttribute('aria-label', card.dataset.description);
          button.dataset.description = card.dataset.description;

          const image = card.querySelector('img');
          if (image) {
            const copy = image.cloneNode(true);
            copy.className = 'block w-full h-full object-contain';
            button.appendChild(copy);
          }
          slide.appendChild(button);
          list.appendChild(slide);
        });

        track.appendChild(list);
        gallery.appendChild(track);
        slideshowCounter.classList.toggle('hidden', visibleCards.length === 0);

        if (visibleCards.length === 0) {
          return;
        }

        splide = new Splide(gallery, {
          type: 'fade',
          perPage: 1,
          rewind: true,
          arrows: true,
          pagination: true,
          keyboard: 'global',
          i18n: {
            prev: translations[currentLanguage].previous_slide,
            next: translations[currentLanguage].next_slide,
            first: translations[currentLanguage].first_slide,
            last: translations[currentLanguage].last_slide,
          },
          reducedMotion: {
            speed: 0,
            rewindSpeed: 0,
          },
        });
        splide.on('mounted', function () {
          updateSlideCounter(0, visibleCards.length);
        });
        splide.on('move', function (newIndex) {
          updateSlideCounter(newIndex, visibleCards.length);
        });
        splide.mount();
      }

      function applyFiltersAndSort() {
        const query = searchInput.value.trim().toLocaleLowerCase(currentLanguage);
        const collection = collectionFilter.value;
        const type = typeFilter.value;
        const ordered = sortedCards();
        const visibleCards = [];

        ordered.forEach(function (card) {
          const matchesCollection = collection === 'all' || card.dataset.status === collection;
          const types = card.dataset.type.split(/\s+/);
          const matchesType = type === 'all' || types.includes(type);
          const matchesSearch = !query || card.dataset.description.toLocaleLowerCase(currentLanguage).includes(query);
          const visible = matchesCollection && matchesType && matchesSearch;
          card.hidden = !visible;
          card.classList.toggle('type-hidden', !visible);
          if (visible) {
            visibleCards.push(card);
          }
        });

        const countLabel = translations[currentLanguage].results_count;
        resultsStatus.textContent = countLabel.replace('{count}', String(visibleCards.length));

        if (orientationFilter.value === 'slideshow') {
          gallery.classList.remove('orientation-vertical', 'orientation-horizontal');
          gallery.classList.add('orientation-slideshow');
          buildSlideshow(visibleCards);
        }
        else {
          slideshowCounter.classList.add('hidden');
          gallery.classList.remove('orientation-horizontal', 'orientation-slideshow');
          gallery.classList.add('orientation-' + orientationFilter.value);
          restoreCards();
        }
      }

      function openLightbox(image, description) {
        previousFocus = document.activeElement;
        lightboxImage.src = image.currentSrc || image.src;
        lightboxImage.alt = image.alt || description;
        lightboxCaption.textContent = description;
        lightbox.classList.toggle('orientation-horizontal', orientationFilter.value === 'horizontal');
        setBackgroundInert(true);
        lightbox.hidden = false;
        document.body.style.overflow = 'hidden';
        lightboxClose.focus();
      }

      function setBackgroundInert(inert) {
        [
          document.querySelector('header'),
          document.querySelector('.synopsis'),
          document.querySelector('.controls'),
          resultsStatus,
          document.getElementById('gallery-heading'),
          slideshowCounter,
          gallery,
          document.querySelector('footer'),
          document.getElementById('dark-mode-toggle'),
          document.getElementById('audio-toggle'),
        ].forEach(function (element) {
          if (element) {
            element.inert = inert;
          }
        });
      }

      function closeLightbox() {
        if (lightbox.hidden) {
          return;
        }
        lightbox.hidden = true;
        lightboxImage.removeAttribute('src');
        lightbox.classList.remove('orientation-horizontal');
        document.body.style.overflow = '';
        setBackgroundInert(false);
        if (previousFocus && typeof previousFocus.focus === 'function') {
          previousFocus.focus();
        }
      }

      function trapLightboxFocus(event) {
        if (lightbox.hidden || event.key !== 'Tab') {
          return;
        }
        event.preventDefault();
        lightboxClose.focus();
      }

      gallery.addEventListener('click', function (event) {
        const card = event.target.closest('.guitar-section');
        const slideButton = event.target.closest('.splide-lightbox-trigger');
        const target = card || slideButton;
        if (!target) {
          return;
        }
        const image = target.querySelector('img');
        if (image) {
          openLightbox(image, target.dataset.description || image.alt);
        }
      });
      gallery.addEventListener('keydown', function (event) {
        if ((event.key === 'Enter' || event.key === ' ') && event.target.closest('.guitar-section')) {
          event.preventDefault();
          event.target.closest('.guitar-section').click();
        }
      });
      lightboxClose.addEventListener('click', closeLightbox);
      lightbox.addEventListener('click', function (event) {
        if (event.target === lightbox) {
          closeLightbox();
        }
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          closeLightbox();
        }
        if (event.key === 'Tab') {
          trapLightboxFocus(event);
        }
        if (event.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(event.target.tagName)) {
          event.preventDefault();
          searchInput.focus();
        }
      });

      const darkModeToggle = document.getElementById('dark-mode-toggle');
      let isDark = false;
      try {
        const savedTheme = localStorage.getItem('guitars-dark-mode');
        isDark = savedTheme === null
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
          : savedTheme === 'true';
      }
      catch (error) {
        isDark = false;
      }
      function setDarkMode(dark) {
        isDark = dark;
        document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
        darkModeToggle.textContent = dark ? '🌙' : '☀️';
        darkModeToggle.setAttribute('aria-pressed', String(dark));
        darkModeToggle.setAttribute('aria-label', dark
          ? translations[currentLanguage].dark_mode_light_label
          : translations[currentLanguage].dark_mode_dark_label);
        try {
          localStorage.setItem('guitars-dark-mode', String(dark));
        }
        catch (error) {
          return;
        }
      }
      setDarkMode(isDark);
      darkModeToggle.addEventListener('click', function () {
        setDarkMode(!isDark);
      });

      [
        languageFilter,
        searchInput,
        sortFilter,
        collectionFilter,
        typeFilter,
      ].forEach(function (element) {
        element.addEventListener(element === searchInput ? 'input' : 'change', function () {
          if (element === languageFilter) {
            try {
              localStorage.setItem('guitar-language', languageFilter.value);
            }
            catch (error) {
              // Language preference is optional when storage is disabled.
            }
            updateLanguage();
          }
          else {
            applyFiltersAndSort();
          }
        });
      });
      orientationFilter.addEventListener('change', function () {
        try {
          localStorage.setItem('guitars-orientation', orientationFilter.value);
        }
        catch (error) {
          // Orientation preference is optional when storage is disabled.
        }
        applyFiltersAndSort();
      });

      try {
        const savedLanguage = localStorage.getItem('guitar-language');
        if (savedLanguage && translations[savedLanguage]) {
          languageFilter.value = savedLanguage;
        }
        const savedOrientation = localStorage.getItem('guitars-orientation');
        if (['vertical', 'horizontal', 'slideshow'].includes(savedOrientation)) {
          orientationFilter.value = savedOrientation;
        }
      }
      catch (error) {
        // The site remains usable when storage is unavailable.
      }

      updateLanguage();
    },
  };
})(Drupal);
