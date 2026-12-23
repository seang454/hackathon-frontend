export const THEME_KEY = 'wfc-theme';
export const MOTION_KEY = 'wfc-sky-motion';

/** Runs before first paint, so the page never flashes the wrong theme.
 *  Only weak phones, very little memory or data saving start with light effects.
 *  Sets <html data-theme="light|dark" data-perf="high|low" data-sky="on|off">. */
export const displayBootScript = `(function(){var d=document.documentElement,g=function(s,k){try{return s.getItem(k)}catch(e){return null}};
var t=g(localStorage,'${THEME_KEY}');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';d.dataset.theme=t;
var n=navigator,c=n.connection||{};d.dataset.perf=(c.saveData||(n.deviceMemory&&n.deviceMemory<=2)||(matchMedia('(pointer: coarse)').matches&&n.hardwareConcurrency&&n.hardwareConcurrency<=4))?'low':'high';
d.dataset.sky=g(localStorage,'${MOTION_KEY}')==='off'?'off':'on'})()`;
