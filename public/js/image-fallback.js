// Install before body images load. Older Safari versions cannot decode WebP.
// Keep the efficient primary images; retry only failed local images as JPEG.
(function () {
  document.addEventListener('error', function (event) {
    var image = event.target;
    if (!image || image.tagName !== 'IMG' || image.getAttribute('data-jpeg-retry')) return;
    var link = document.createElement('a');
    link.href = image.src;
    if (link.host !== window.location.host || !/^\/images\/[a-z0-9/_-]+\.webp$/i.test(link.pathname)) return;
    image.setAttribute('data-jpeg-retry', 'true');
    image.src = link.href.replace(/\.webp(?=[?#]|$)/i, '.jpg');
  }, true);
}());
