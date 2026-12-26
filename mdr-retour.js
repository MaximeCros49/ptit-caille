/* MDR : retour à la page d'accueil — suivi écart-type et P'tit Caillé.
   Aucun accès aux données, scores, identifiants ou stockage de l'application. */
(() => {
  'use strict';
  function install() {
    if (document.getElementById('mdr-retour')) return;
    const link = document.createElement('a');
    link.id = 'mdr-retour';
    link.href = 'https://maximecros49.github.io/#retour-mdr';
    link.setAttribute('aria-label', 'Retour au bureau MDR');
    link.title = 'Retour à l’accueil MDR';
    const img = document.createElement('img');
    img.src = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNzAgNjQiIHJvbGU9ImltZyIgYXJpYS1sYWJlbD0iTURSIj48cmVjdCB3aWR0aD0iMTcwIiBoZWlnaHQ9IjY0IiByeD0iNSIgZmlsbD0iI2ZiZjZlOCIvPjxyZWN0IHg9IjYiIHk9IjYiIHdpZHRoPSIxMS41IiBoZWlnaHQ9IjExLjUiIHJ4PSIyIiBmaWxsPSIjYjhlZGI5Ii8+PHJlY3QgeD0iMTkiIHk9IjYiIHdpZHRoPSIxMS41IiBoZWlnaHQ9IjExLjUiIHJ4PSIyIiBmaWxsPSIjYThlMWFlIi8+PHJlY3QgeD0iMzIiIHk9IjYiIHdpZHRoPSIxMS41IiBoZWlnaHQ9IjExLjUiIHJ4PSIyIiBmaWxsPSIjOGRjZWEwIi8+PHJlY3QgeD0iNDUiIHk9IjYiIHdpZHRoPSIxMS41IiBoZWlnaHQ9IjExLjUiIHJ4PSIyIiBmaWxsPSIjNmZiNzhjIi8+PHJlY3QgeD0iNiIgeT0iMTkiIHdpZHRoPSIxMS41IiBoZWlnaHQ9IjExLjUiIHJ4PSIyIiBmaWxsPSIjYTBkYmE5Ii8+PHJlY3QgeD0iMTkiIHk9IjE5IiB3aWR0aD0iMTEuNSIgaGVpZ2h0PSIxMS41IiByeD0iMiIgZmlsbD0iIzg3Y2E5ZSIvPjxyZWN0IHg9IjMyIiB5PSIxOSIgd2lkdGg9IjExLjUiIGhlaWdodD0iMTEuNSIgcng9IjIiIGZpbGw9IiM2NGIzODkiLz48cmVjdCB4PSI0NSIgeT0iMTkiIHdpZHRoPSIxMS41IiBoZWlnaHQ9IjExLjUiIHJ4PSIyIiBmaWxsPSIjMzc5NzZlIi8+PHJlY3QgeD0iNiIgeT0iMzIiIHdpZHRoPSIxMS41IiBoZWlnaHQ9IjExLjUiIHJ4PSIyIiBmaWxsPSIjNzhjMzhmIi8+PHJlY3QgeD0iMTkiIHk9IjMyIiB3aWR0aD0iMTEuNSIgaGVpZ2h0PSIxMS41IiByeD0iMiIgZmlsbD0iIzVkYjI4NiIvPjxyZWN0IHg9IjMyIiB5PSIzMiIgd2lkdGg9IjExLjUiIGhlaWdodD0iMTEuNSIgcng9IjIiIGZpbGw9IiMzNTk3NmYiLz48cmVjdCB4PSI0NSIgeT0iMzIiIHdpZHRoPSIxMS41IiBoZWlnaHQ9IjExLjUiIHJ4PSIyIiBmaWxsPSIjMTM3OTU4Ii8+PHJlY3QgeD0iNiIgeT0iNDUiIHdpZHRoPSIxMS41IiBoZWlnaHQ9IjExLjUiIHJ4PSIyIiBmaWxsPSIjNGNhZDdlIi8+PHJlY3QgeD0iMTkiIHk9IjQ1IiB3aWR0aD0iMTEuNSIgaGVpZ2h0PSIxMS41IiByeD0iMiIgZmlsbD0iIzI1OGE2NiIvPjxyZWN0IHg9IjMyIiB5PSI0NSIgd2lkdGg9IjExLjUiIGhlaWdodD0iMTEuNSIgcng9IjIiIGZpbGw9IiMwODZiNTMiLz48cmVjdCB4PSI0NSIgeT0iNDUiIHdpZHRoPSIxMS41IiBoZWlnaHQ9IjExLjUiIHJ4PSIyIiBmaWxsPSIjMDM0NzNmIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNjQgMTguNSkgc2NhbGUoLjIwKSI+PGcgZmlsbD0iIzA3MzgzYiIgZmlsbC1ydWxlPSJldmVub2RkIj48cGF0aCBkPSJNMCAxMzBWMGg0NmwzOCA1NUwxMjIgMGg0NnYxMzBoLTQzVjU4TDg0IDExMiA0MyA1OHY3MnoiLz48cGF0aCBkPSJNMTgwIDBoNjljNTQgMCA3OCAyNSA3OCA2NXMtMjQgNjUtNzggNjVoLTY5eiBNMjI0IDM3djU2aDIzYzIzIDAgMzUtOSAzNS0yOHMtMTItMjgtMzUtMjh6Ii8+PHBhdGggZD0iTTMzOSAwaDg3YzM4IDAgNTYgMTkgNTYgNDcgMCAyMC0xMSAzNC0yOCA0MWwzOSA0MmgtNTZsLTM5LTQ1aC0xNXY0NWgtNDR6IE0zODMgMzV2MjNoMzhjMTEgMCAxNy00IDE3LTEyIDAtNy02LTExLTE3LTExeiIvPjwvZz48L2c+PC9zdmc+";
    img.alt = 'MDR';
    img.width = 100;
    img.height = 38;
    link.append(img);
    const style = document.createElement('style');
    style.textContent = `
      #mdr-retour {display:inline-flex!important;align-items:center;justify-content:center;flex:0 0 auto;box-sizing:border-box;width:106px;min-height:44px;padding:3px;border:1px solid #9bae9f;border-radius:5px;background:#fbf6e8;text-decoration:none;vertical-align:middle;line-height:1;cursor:pointer;transition:transform .15s,background .15s;margin-inline-end:4px;}
      #mdr-retour img {display:block;width:100%;height:auto;max-width:100%;object-fit:contain;filter:none;}
      #mdr-retour:hover {background:#fffaf0;transform:translateY(-1px);}
      #mdr-retour:focus-visible {outline:3px solid #35976f;outline-offset:3px;}
      @media(max-width:700px){#mdr-retour{width:78px;margin-inline-end:2px;}}
      #mdr-retour.mdr-fallback {position:fixed;left:8px;top:8px;z-index:10000;}
      @media(prefers-reduced-motion:reduce){#mdr-retour{transition:none;}}
    `;
    document.head.append(style);
    const brand = document.querySelector('header .brand, .site-header .brand') || document.querySelector('header, .site-header');
    if (brand) brand.prepend(link);
    else { link.classList.add('mdr-fallback'); document.body.prepend(link); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
})();
