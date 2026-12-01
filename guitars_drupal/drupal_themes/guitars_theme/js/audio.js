(function () {
  'use strict';

  const toggle = document.getElementById('audio-toggle');
  const status = document.getElementById('audio-status');
  const gallery = document.getElementById('guitars-section');
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  const frequencies = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 493.88, 261.63];
  const sequence = [392, 493.88, 587.33, 783.99, 587.33, 493.88];
  let audioContext = null;
  let isPlaying = false;
  let sequenceIndex = 0;
  let timer = null;

  if (!toggle || !AudioContextConstructor) {
    if (toggle) {
      toggle.disabled = true;
      const language = window.currentLanguage || 'en';
      const translation = window.translations && window.translations[language];
      toggle.setAttribute('aria-label', translation
        ? translation.audio_unsupported
        : 'Audio is not supported by this browser');
    }
    return;
  }

  function playTone(frequency, duration, volume, waveform) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = waveform;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }

  function playNextBackgroundNote() {
    if (!isPlaying) {
      return;
    }
    playTone(sequence[sequenceIndex % sequence.length], 0.32, 0.12, 'triangle');
    sequenceIndex++;
    timer = window.setTimeout(playNextBackgroundNote, 400);
  }

  function setPlaying(playing) {
    isPlaying = playing;
    toggle.textContent = playing ? '🔊' : '🔇';
    toggle.setAttribute('aria-pressed', String(playing));
    const language = window.currentLanguage || 'en';
    const translation = window.translations && window.translations[language];
    toggle.setAttribute('aria-label', translation
      ? (playing ? translation.audio_stop_label : translation.audio_play_label)
      : (playing ? 'Stop background music' : 'Play background music'));
    if (status) {
      status.textContent = translation
        ? (playing ? translation.audio_on : translation.audio_off)
        : (playing ? 'Background music is on.' : 'Background music is off.');
    }
    if (playing) {
      playNextBackgroundNote();
    }
    else {
      window.clearTimeout(timer);
    }
  }

  toggle.addEventListener('click', function () {
    if (!audioContext) {
      audioContext = new AudioContextConstructor();
    }
    if (isPlaying) {
      setPlaying(false);
      return;
    }
    audioContext.resume().then(function () {
      setPlaying(true);
    }).catch(function () {
      setPlaying(false);
      if (status) {
        const language = window.currentLanguage || 'en';
        const translation = window.translations && window.translations[language];
        status.textContent = translation
          ? translation.audio_error
          : 'Background audio could not be started.';
      }
    });
  });

  document.addEventListener('guitars:language-change', function (event) {
    const translation = window.translations[event.detail.language];
    toggle.setAttribute('aria-label', isPlaying ? translation.audio_stop_label : translation.audio_play_label);
  });

  if (gallery) {
    gallery.addEventListener('pointerover', function (event) {
      if (!isPlaying) {
        return;
      }
      const card = event.target.closest('.guitar-section');
      if (!card || card.contains(event.relatedTarget)) {
        return;
      }
      const guitarIndex = Number(card.dataset.index) || 0;
      playTone(frequencies[guitarIndex % frequencies.length], 0.25, 0.18, 'sawtooth');
    });
  }

  window.addEventListener('pagehide', function () {
    setPlaying(false);
    if (audioContext) {
      audioContext.close();
    }
  });
})();
