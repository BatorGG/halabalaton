/* Edit these two settings before publishing. The email is intentionally blank. */
const PROPERTY_NAME = 'Balaton House';
const BOOKING_EMAIL = ''; // e.g. 'your-real-email@example.com'

// Change this to a full street address or "latitude, longitude" to show the house.
const MAP_LOCATION = '46.971304, 17.870268';
const MAP_ZOOM = 17; // Use 17 for a closer street view.

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const mapQuery = encodeURIComponent(MAP_LOCATION);
const mapFrame = $('.location-map');
const mapUrl = `https://maps.google.com/maps?q=${mapQuery}&z=${MAP_ZOOM}&output=embed`;

$('#map-link').href =
    `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

function loadMap() {
    const section = mapFrame.parentElement;

    function sizeMap() {
        const width = section.clientWidth;
        if (!width) return;

        mapFrame.width = width;
        mapFrame.style.width = width + "px";
        mapFrame.style.maxWidth = "100%";
        mapFrame.height = mapFrame.clientHeight || 320;

        if (!mapFrame.hasAttribute('src')) {
            mapFrame.loading = 'eager';
            mapFrame.src = mapUrl;
        }
    }

    sizeMap();

    if ('ResizeObserver' in window) {
        new ResizeObserver(sizeMap).observe(section);
    } else {
        window.addEventListener('resize', sizeMap);
    }
}

if ('IntersectionObserver' in window) {
    const mapObserver = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;

        mapObserver.disconnect();
        requestAnimationFrame(loadMap);
    }, { rootMargin: '200px 0px' });

    mapObserver.observe(mapFrame);
} else {
    loadMap();
}

const header = $('#header');
const menu = $('.menu-toggle');
const links = $('#nav-links');
function closeMenu() {
  links.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Open menu');
  menu.querySelector('use').setAttribute('href', '#i-menu');
}
menu.addEventListener('click', () => {
  if (links.classList.contains('open')) return closeMenu();
  links.classList.add('open');
  menu.setAttribute('aria-expanded', 'true');
  menu.setAttribute('aria-label', 'Close menu');
  menu.querySelector('use').setAttribute('href', '#i-close');
});
$$('#nav-links a').forEach(a => a.addEventListener('click', closeMenu));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
function updateHeader() { header.classList.toggle('scrolled', window.scrollY > 90); }
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();
$('#year').textContent = new Date().getFullYear();

// Reveal sections on scroll; no content is hidden if JS or IntersectionObserver is unavailable.
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.06 });
  document.body.classList.add('js-reveal');
  $$('.reveal').forEach(el => observer.observe(el));
  // Keep the floating booking button clear of the form and map controls.
  const visibleSections = new Set();
  const bookingObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visibleSections.add(entry.target);
      else visibleSections.delete(entry.target);
    }
    $('.mobile-book').classList.toggle('hide', visibleSections.size > 0);
  });
  $$('#booking, #location').forEach(section => bookingObserver.observe(section));
}

// Gallery: use the same image sources as the thumbnails, so only HTML needs changing.
const gallery = $$('.gallery-photo');
const lightbox = $('#lightbox');
let photoIndex = 0;
let lastFocus;
function showPhoto(index) {
  photoIndex = (index + gallery.length) % gallery.length;
  const item = gallery[photoIndex];
  const image = item.querySelector('img');
  $('#lightbox-img').src = image.src;
  $('#lightbox-img').alt = image.alt;
  $('#lightbox-caption').textContent = `${item.dataset.caption} · ${photoIndex + 1} / ${gallery.length}`;
}
function openGallery(index) {
  lastFocus = document.activeElement;
  showPhoto(index);
  lightbox.showModal();
  $('.lightbox-close').focus();
}
gallery.forEach((item, index) => item.addEventListener('click', () => openGallery(index)));
$('#all-photos').addEventListener('click', () => openGallery(0));
$('.lightbox-close').addEventListener('click', () => lightbox.close());
$('.lightbox-prev').addEventListener('click', () => showPhoto(photoIndex - 1));
$('.lightbox-next').addEventListener('click', () => showPhoto(photoIndex + 1));
lightbox.addEventListener('close', () => lastFocus?.focus());
lightbox.addEventListener('click', e => { if (e.target === lightbox) lightbox.close(); });
lightbox.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') showPhoto(photoIndex - 1);
  if (e.key === 'ArrowRight') showPhoto(photoIndex + 1);
});
let startX = null;
lightbox.addEventListener('touchstart', e => { startX = e.changedTouches[0].clientX; }, { passive: true });
lightbox.addEventListener('touchend', e => {
  if (startX === null) return;
  const delta = e.changedTouches[0].clientX - startX;
  if (Math.abs(delta) > 60) showPhoto(photoIndex + (delta < 0 ? 1 : -1));
  startX = null;
}, { passive: true });

// Date handling uses calendar days, avoiding timezone and DST errors.
const localISO = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const nextDay = value => {
  const date = new Date(value + 'T12:00:00');
  date.setDate(date.getDate() + 1);
  return localISO(date);
};
const today = localISO(new Date());
const checkIn = $('#check-in');
const checkOut = $('#check-out');
const guests = $('#guests');
const result = $('#enquiry-result');
function setDateLimits(start, end) {
  start.min = today;
  end.min = nextDay(start.value || today);
  if (end.value && end.value < end.min) end.value = '';
}
function getNights(start, end) {
  if (!start || !end) return 0;
  return Math.round((Date.parse(end) - Date.parse(start)) / 86400000);
}
function updateSummary() {
  const nights = getNights(checkIn.value, checkOut.value);
  const count = Number(guests.value);
  $('#stay-summary').textContent = nights > 0
    ? `${nights} night${nights === 1 ? '' : 's'} · ${count} guest${count === 1 ? '' : 's'} · Price on request`
    : 'Select your dates to plan your stay.';
}
function setupDates(start, end, callback = () => {}) {
  setDateLimits(start, end);
  start.addEventListener('change', () => { setDateLimits(start, end); callback(); });
  end.addEventListener('change', callback);
}
const quickIn = $('#quick-in'), quickOut = $('#quick-out');
setupDates(quickIn, quickOut);
setupDates(checkIn, checkOut, updateSummary);
guests.addEventListener('change', updateSummary);
$('#quick-book').addEventListener('submit', event => {
  event.preventDefault();
  checkIn.value = quickIn.value;
  setDateLimits(checkIn, checkOut);
  checkOut.value = quickOut.value;
  guests.value = $('#quick-guests').value;
  updateSummary();
  result.hidden = true;
  $('#booking').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
});
$('#booking-form').addEventListener('input', () => { result.hidden = true; });
$('#booking-form').addEventListener('submit', event => {
  event.preventDefault();
  const nights = getNights(checkIn.value, checkOut.value);
  if (checkIn.value < today || nights < 1) {
    $('#stay-summary').textContent = 'Please choose valid future dates with check-out after check-in.';
    return;
  }
  const form = Object.fromEntries(new FormData(event.currentTarget));
  const message = `Hello ${PROPERTY_NAME},\n\nI would like to enquire about a stay.\n\nCheck-in: ${form.checkIn}\nCheck-out: ${form.checkOut}\nNights: ${nights}\nGuests: ${form.guests}\nName: ${form.name}\nEmail: ${form.email}\n${form.message ? '\nMessage: ' + form.message + '\n' : ''}\nCould you please confirm availability and pricing?\n\nThank you!`;
  $('#enquiry-text').value = message;
  $('#enquiry-status').textContent = BOOKING_EMAIL
    ? 'Your enquiry is ready. Open your email app to send it to the host.'
    : 'Your enquiry is ready to copy. No message has been sent; a host email has not been configured yet.';
  const emailLink = $('#email-enquiry');
  emailLink.hidden = !BOOKING_EMAIL;
  if (BOOKING_EMAIL) emailLink.href = `mailto:${BOOKING_EMAIL}?subject=${encodeURIComponent('Booking enquiry - ' + PROPERTY_NAME)}&body=${encodeURIComponent(message)}`;
  result.hidden = false;
  $('#enquiry-text').focus({ preventScroll: true });
});
$('#copy-enquiry').addEventListener('click', async () => {
  const field = $('#enquiry-text');
  try {
    if (!navigator.clipboard) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(field.value);
    $('#enquiry-status').textContent = 'Enquiry copied. No email has been sent.';
  } catch {
    field.select();
    const copied = document.execCommand('copy');
    $('#enquiry-status').textContent = copied ? 'Enquiry copied. No email has been sent.' : 'Select and copy the enquiry manually.';
  }
});

// Neutral background when a remote stock image cannot load; replace URLs with local files.
$$('img').forEach(img => {
  if (img.id === 'lightbox-img') return;
  const fallback = () => img.classList.add('image-unavailable');
  img.addEventListener('error', fallback);
  if (img.complete && !img.naturalWidth) fallback();
});
