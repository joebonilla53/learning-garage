// Tablet + native app glue for Learning Garage. Loaded in <head> before the app's own scripts.
// - In the Android/iPad apps (Capacitor): routes speechSynthesis to the tablet's own text-to-speech engine,
//   because the Android WebView has no Web Speech API. The app keeps calling speechSynthesis as usual.
// - Android back button goes to the home screen instead of closing the app.
// - In Safari/Chrome: wakes up speech on the first tap (iPad Safari stays silent until a tap has spoken).
(function () {
  var C = window.Capacitor;
  var isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
  var root = document.documentElement;
  root.classList.add(isNative ? 'native-app' : 'web-app');
  if (isNative) root.classList.add('native-' + C.getPlatform());

  if (isNative) {
    var call = function (method, opts) {
      return C.nativePromise('TextToSpeech', method, opts || {});
    };
    var Utterance = function (text) {
      this.text = text || '';
      this.lang = 'en-US'; this.rate = 1; this.pitch = 1; this.volume = 1; this.voice = null;
      this.onstart = null; this.onend = null; this.onerror = null;
    };
    var synth = {
      speaking: false, pending: false, paused: false, onvoiceschanged: null,
      getVoices: function () { return []; },
      cancel: function () { synth.speaking = false; call('stop').catch(function () {}); },
      pause: function () {}, resume: function () {},
      addEventListener: function () {}, removeEventListener: function () {},
      speak: function (u) {
        if (!u || !u.text) return;
        synth.speaking = true;
        if (u.onstart) try { u.onstart({ utterance: u }); } catch (e) {}
        call('speak', {
          text: u.text, lang: u.lang || 'en-US',
          rate: u.rate || 1, pitch: u.pitch || 1, volume: u.volume == null ? 1 : u.volume,
          category: 'playback', queueStrategy: 0
        }).then(function () {
          synth.speaking = false;
          if (u.onend) try { u.onend({ utterance: u }); } catch (e) {}
        }, function (err) {
          synth.speaking = false;
          if (u.onerror) try { u.onerror({ utterance: u, error: String(err && err.message || err) }); } catch (e) {}
        });
      }
    };
    try { Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true, writable: true }); }
    catch (e) { window.speechSynthesis = synth; }
    window.SpeechSynthesisUtterance = Utterance;

    if (C.getPlatform() === 'android' && C.addListener) {
      C.addListener('App', 'backButton', function () {
        var btn = document.querySelector('.screen.active .home-btn');
        if (btn) btn.click();
        else C.nativePromise('App', 'minimizeApp', {}).catch(function () {});
      });
    }
    return;
  }

  // Web (Safari on iPad, Chrome on Android, Silk on Fire): unlock speech on the first touch.
  if ('speechSynthesis' in window) {
    var unlock = function () {
      document.removeEventListener('touchend', unlock, true);
      document.removeEventListener('click', unlock, true);
      try {
        if (!speechSynthesis.speaking) {
          var u = new SpeechSynthesisUtterance(' ');
          u.volume = 0;
          speechSynthesis.speak(u);
        }
      } catch (e) {}
    };
    document.addEventListener('touchend', unlock, true);
    document.addEventListener('click', unlock, true);
  }
})();
