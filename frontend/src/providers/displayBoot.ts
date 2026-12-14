import { env } from '@/config/env';

export const THEME_KEY = 'wfc-theme';
export const MOTION_KEY = 'wfc-sky-motion';

/** Runs before first paint, so the page never flashes the wrong theme.
 *  Only weak phones, very little memory or data saving start with light effects.
 *  Sets <html data-theme="light|dark" data-perf="high|low" data-sky="on|off">. */
export const displayBootScript = `(function(){var d=document.documentElement,g=function(s,k){try{return s.getItem(k)}catch(e){return null}};
var t=g(localStorage,'${THEME_KEY}');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';d.dataset.theme=t;
var n=navigator,c=n.connection||{};d.dataset.perf=(c.saveData||(n.deviceMemory&&n.deviceMemory<=2)||(matchMedia('(pointer: coarse)').matches&&n.hardwareConcurrency&&n.hardwareConcurrency<=4))?'low':'high';
d.dataset.sky=g(localStorage,'${MOTION_KEY}')==='off'?'off':'on'})()`;

/** Version 2 pages: asks for the data while the JavaScript is still downloading, which saves seconds on a slow phone.
 *  lib/api/client.ts picks these requests up. If one fails, the normal request and its retries take over. */
export const earlyDataScript = `(function(){if(location.pathname.indexOf('/classic')===0)return;var c='${env.defaultCommune}';try{var s=localStorage.getItem('wfc-commune');if(/^[0-9]{6}$/.test(s||''))c=s}catch(e){}
var w=window.__wfcEarly={};['/communes/'+c,'/forecast/'+c+'?scenario=normal','/readings/now'].forEach(function(p){w[p]=fetch('${env.apiUrl}'+p,{headers:{Accept:'application/json'}}).then(function(r){return r.ok?r.json():null},function(){return null})})})()`;
