/**
 * Run in <head> ([locale]/layout.tsx). What is under the home page's opening
 * is laid out as it comes near (home.css, content-visibility), so its height
 * is a guess until then. An address that names a section (/ar#pricing), or a
 * press on a link to one, has the whole page laid out first, and the browser
 * lands on the section and not short of it. Nobody else waits for that.
 */
export const wholePageScript = `(function(){var h=document.documentElement,w=function(){h.setAttribute("data-whole","")};if(location.hash.length>1)w();addEventListener("click",function(e){if(e.target.closest&&e.target.closest('a[href*="#"]'))w()},true)})()`;
