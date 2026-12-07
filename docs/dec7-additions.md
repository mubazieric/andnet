# December 7 additions

Reviewed new Andie EU Client messages and marked images:

- December 6, 11:20 PM: Gallery menu. Added `/gallery`, grouped into CCTV,
  Internet and Solar, with the 22 unique previously supplied product photos.
  Captions explicitly identify examples, not installation-project evidence.
  Gallery pictures, titles, captions and categories are editable in the admin.
- December 6, 11:23–11:29 PM: pictures show question marks on a MacBook,
  but work on a phone. The screenshot shows failed image decoding/loading.
  An older Safari without WebP support is a plausible cause, not a confirmed
  diagnosis: no browser/OS version was supplied. Added JPEG copies of every
  bundled WebP and an early, one-retry fallback for failed local WebP images.
  Modern browsers continue using WebP; PNG navigation/hero artwork also works
  without WebP decoding. Regenerate copies with `python3 scripts/jpeg-fallbacks.py`
  (requires Pillow) when changing bundled WebP assets.
- 7:05 AM: append “that delivers products, services and solutions countrywide”
  after Uganda in the first-slide introduction, preserving surrounding text.
- 7:35–7:42 AM: replace CCTV navigation icon with supplied yellow camera badge,
  Internet icon with supplied yellow globe.
- 7:52–7:57 AM: replace Solar navigation icon with supplied panel/sun artwork.
- 8:08–8:09 AM: replace first-slide square-framed logo with supplied circular
  logo. The header logo stays unchanged. Assets are cropped/optimised locally,
  with transparent backgrounds rather than black screenshot surrounds.

The one-time `_dec7AdditionsUpdate` preserves later admin changes. Existing
catalogue IDs, prices, image selections, contact data and slideshow timing stay
unchanged. The first-slide logo and navigation icons have backoffice controls.

## Dashboard alignment

The overview now shows draft-aware gallery, service-card and solution-guide
counts; supplied navigation artwork; separate header/first-slide logo previews;
direct editor links; and homepage, gallery and catalogue preview links. Gallery
and slideshow/navigation editing are prominent common tasks. Archived About
copy is explicitly described as non-public. The image fallback is also loaded
by the admin so its bundled image previews can retry as JPEG on older browsers.

## Editorial wording cleanup

Removed photo-provenance labels, generic gallery captions and editorial
disclaimers from the public gallery, catalogue, image descriptions and metadata.
Admin help now uses direct business language without image-provenance labels or
implementation history. A one-time caption cleanup removes only the original
boilerplate, preserving custom captions, product data and compatibility details.
