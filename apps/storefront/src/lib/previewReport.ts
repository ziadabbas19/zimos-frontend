/**
 * What a preview tells the dashboard page framing it, from a script run while
 * the page is parsed (the preview page only; no shopper's page has it).
 *
 *   { type: "zimos:painted" }       its first screen is there: the store's own words and the
 *                                   pictures in view. The frame's load event waits for every
 *                                   picture down the page, seconds later on a long one.
 *   { type: "zimos:still", html }   the same first screen as plain HTML, when it was asked for:
 *                                   no scripts, and nothing from far below the fold. The
 *                                   dashboard keeps it and shows it at once the next time
 *                                   (merchant-dashboard/src/lib/storeStills.ts).
 *
 * Told to the one origin that posted the preview, and to nobody else.
 */
export interface PreviewReport {
  origin: string;
  still: boolean;
}

/** Nobody waits longer than this for a slow picture or font. */
const PATIENCE_MS = 2500;
/** How much of the page a still keeps, in screens: the frame shows one. */
const KEPT_SCREENS = 1.5;
/** A still is the page as it came to rest: its entrances do not play again each time it is shown. */
const AT_REST = "*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important}";
/** A still larger than this is not sent. */
const MAX_STILL_CHARS = 2_000_000;

export function previewReportScript(report: PreviewReport | null): string {
  if (!report) return "";
  return `(function(){
var to=${JSON.stringify(report.origin).replace(/</g, "\\u003c")},still=${report.still ? "true" : "false"},d=document;
if(window.parent===window)return;
function tell(m){try{window.parent.postMessage(m,to)}catch(_){}}
function inView(i){var r=i.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight}
function pictures(then){var left=1;function one(){if(--left===0)then()}
[].forEach.call(d.images,function(i){if(!i.complete&&inView(i)){left++;i.addEventListener("load",one,{once:true});i.addEventListener("error",one,{once:true})}});one()}
function settled(then){var done=false;function go(){if(!done){done=true;then()}}
setTimeout(go,${PATIENCE_MS});pictures(function(){d.fonts&&d.fonts.ready?d.fonts.ready.then(go,go):go()})}
function prune(live,copy,limit){for(var n=live.children.length-1;n>=0;n--){var a=live.children[n],b=copy.children[n];if(!b)continue;
if(a.getBoundingClientRect().top>limit)b.remove();else prune(a,b,limit)}}
function take(){try{scrollTo(0,0);var root=d.documentElement,copy=root.cloneNode(true);
prune(d.body,copy.querySelector("body"),innerHeight*${KEPT_SCREENS});
[].forEach.call(copy.querySelectorAll("script,noscript,template,iframe,base,nextjs-portal,link[rel=preload],link[rel=modulepreload],link[rel=prefetch],link[rel=manifest],meta[http-equiv]"),function(e){e.remove()});
var base=d.createElement("base");base.setAttribute("href",location.origin+"/");var head=copy.querySelector("head");head.insertBefore(base,head.firstChild);
var rest=d.createElement("style");rest.textContent=${JSON.stringify(AT_REST)};copy.querySelector("body").appendChild(rest);
var html="<!doctype html>"+copy.outerHTML;if(html.length<=${MAX_STILL_CHARS})tell({type:"zimos:still",html:html})}catch(_){}}
function start(){settled(function(){tell({type:"zimos:painted"});if(still){if(d.readyState==="complete")setTimeout(take,600);else addEventListener("load",function(){setTimeout(take,600)},{once:true})}})}
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();`;
}
