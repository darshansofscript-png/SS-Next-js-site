export const THEME_STORAGE_KEY = 'sofscript-theme';

/* Runs inline in <head> before first paint:
   - applies the saved theme, else the OS preference (no light/dark flash),
   - adds .js so motion styles that need JavaScript apply from the first frame,
   - holds entrance animations while the intro overlay plays (see IntroOverlay). */
export const BOOT_SCRIPT = `(function(){var d=document.documentElement,t;try{t=localStorage.getItem('${THEME_STORAGE_KEY}')}catch(e){}if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';d.setAttribute('data-theme',t);d.classList.add('js','ss-intro-lock','ss-intro-on');setTimeout(function(){d.classList.remove('ss-intro-lock','ss-intro-on')},6000)})();`;
