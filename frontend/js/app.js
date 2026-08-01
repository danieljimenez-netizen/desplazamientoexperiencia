const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];
const money = value => new Intl.NumberFormat('es-MX', {
  style: 'currency', currency: 'MXN', maximumFractionDigits: 0
}).format(value);

const storage = {
  read(key) {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); }
    catch { return []; }
  },
  write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { throw new Error('El navegador no permitió guardar los datos localmente.'); }
  }
};

const destinations = [
  { name: 'Cancún', time: '25 min', km: 22, price: 650 },
  { name: 'Puerto Morelos', time: '35 min', km: 26, price: 800 },
  { name: 'Playa del Carmen', time: '55 min', km: 56, price: 1250 },
  { name: 'Akumal', time: '1 h 15 min', km: 85, price: 1750 },
  { name: 'Tulum', time: '1 h 40 min', km: 118, price: 2200 },
  { name: 'Riviera Maya', time: '1 h 5 min', km: 68, price: 1450 }
];

const vehicles = [
  { id: 'sedan', name: 'Sedán ejecutivo', passengers: 3, bags: 2, multiplier: 1, icon: '▰', description: 'Discreto, ágil y elegante para parejas o viajeros de negocios.' },
  { id: 'suv', name: 'SUV premium', passengers: 5, bags: 4, multiplier: 1.35, icon: '◆', description: 'Más espacio y comodidad para familias pequeñas.' },
  { id: 'van', name: 'Van privada', passengers: 10, bags: 8, multiplier: 1.55, icon: '▣', description: 'La favorita de familias y grupos con equipaje.' },
  { id: 'group', name: 'Van para grupos', passengers: 16, bags: 12, multiplier: 2.1, icon: '▦', description: 'Capacidad y coordinación para grupos y eventos.' }
];

const bookingVehicles = [
  {
    id: 'nissan-urvan', name: 'Nissan Urvan', passengers: 10, bags: 8, multiplier: 1.55,
    exterior: 'assets/images/nissan-urvan-exterior.png', interior: 'assets/images/nissan-urvan-interior.png'
  },
  {
    id: 'toyota-hiace', name: 'Toyota Hiace', passengers: 12, bags: 10, multiplier: 1.7,
    exterior: 'assets/images/toyota-hiace-exterior.png', interior: 'assets/images/toyota-hiace-interior.png'
  }
];

function calculateQuote(values) {
  if (!values.origin || !values.destination || values.origin === values.destination) {
    throw new Error('Selecciona un origen y un destino diferentes.');
  }
  const route = destinations.find(item => item.name === values.destination)
    || destinations.find(item => item.name === values.origin)
    || { price: 900, km: 35, time: '45 min' };
  const vehicle = bookingVehicles.find(item => item.id === (values.vehicle || 'nissan-urvan')) || bookingVehicles[0];
  const passengers = Math.max(1, Number(values.passengers) || 1);
  if (passengers > vehicle.passengers) {
    throw new Error(`${vehicle.name} admite un máximo de ${vehicle.passengers} pasajeros.`);
  }
  let subtotal = route.price * vehicle.multiplier;
  if (values.tripType === 'round') subtotal *= 1.8;
  const hour = Number((values.hour || '12:00').split(':')[0]);
  if (hour < 6 || hour >= 23) subtotal *= 1.15;
  const extras = values.babySeat ? 180 : 0;
  const discount = String(values.coupon || '').trim().toUpperCase() === 'CARIBE10'
    ? (subtotal + extras) * 0.1 : 0;
  return {
    subtotal: Math.round(subtotal), extras, discount: Math.round(discount),
    total: Math.round(subtotal + extras - discount), vehicle: vehicle.name,
    included: ['Traslado privado', 'Seguimiento de vuelo', 'Equipaje', 'Impuestos y cargos']
  };
}

function showToast(message) {
  const element = $('.toast');
  element.textContent = message;
  element.classList.add('show');
  window.setTimeout(() => element.classList.remove('show'), 3500);
}

$('.menu').addEventListener('click', event => {
  const isOpen = $('#links').classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded', String(isOpen));
});
$$('#links a').forEach(link => link.addEventListener('click', () => $('#links').classList.remove('open')));

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.isIntersecting && entry.target.classList.add('visible'));
  }, { threshold: 0.12 });
  $$('.reveal').forEach(element => revealObserver.observe(element));
} else {
  $$('.reveal').forEach(element => element.classList.add('visible'));
}

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
$$('input[type="date"]').forEach(input => {
  input.min = tomorrow.toISOString().slice(0, 10);
  if (!input.value) input.value = input.min;
});

$('#destinationGrid').innerHTML = destinations.map((item, index) => `
  <article class="destination reveal visible">
    <span class="num">0${index + 1} · ${item.km} KM</span>
    <h3>${item.name}</h3>
    <p>Traslado privado, directo y con seguimiento de vuelo.</p>
    <footer><span>${item.time} aprox.</span><a href="#cotizar" data-destination="${item.name}">Desde ${money(item.price)} →</a></footer>
  </article>`).join('');

function renderFleet(id = 'sedan') {
  const vehicle = vehicles.find(item => item.id === id);
  $('#fleetCard').innerHTML = `
    <div><p class="eyebrow">${vehicle.passengers} PASAJEROS · ${vehicle.bags} MALETAS</p>
    <h3>${vehicle.name}</h3><p>${vehicle.description}</p>
    <div class="fleet-features"><span>❄ Climatización</span><span>✓ Asegurada</span><span>◉ Sanitizada</span></div>
    <a class="btn primary fleet-button" href="#cotizar">Elegir este vehículo →</a></div>
    <div class="fleet-visual" aria-hidden="true">${vehicle.icon}</div>`;
}
renderFleet();

$$('[data-fleet]').forEach(button => button.addEventListener('click', () => {
  $$('[data-fleet]').forEach(item => item.classList.remove('active'));
  button.classList.add('active');
  renderFleet(button.dataset.fleet);
}));

const form = $('#bookingForm');
const formData = () => Object.fromEntries(new FormData(form).entries());
let currentStep = 1;
let lastQuote;

$('#vehicleOptions').innerHTML = bookingVehicles.map((vehicle, index) => `
  <label class="vehicle-choice">
    <input type="radio" name="vehicle" value="${vehicle.id}" ${index === 0 ? 'checked' : ''}>
    <span class="vehicle-gallery">
      <img src="${vehicle.exterior}" alt="Exterior de ${vehicle.name}" loading="lazy">
      <img src="${vehicle.interior}" alt="Interior de ${vehicle.name}" loading="lazy">
    </span>
    <span class="vehicle-name"><b>${vehicle.name}</b><small>${vehicle.passengers} pasajeros · ${vehicle.bags} maletas</small></span>
  </label>`).join('');

function renderQuote() {
  if (!form.origin.value || !form.destination.value) return false;
  try {
    lastQuote = calculateQuote({ ...formData(), babySeat: form.babySeat.checked });
    $('#quoteCard').innerHTML = `<p>RESUMEN DE TU TRASLADO</p>
      <h3>${form.origin.value} → ${form.destination.value}</h3>
      <div class="price-row"><span>Traslado · ${lastQuote.vehicle}</span><b>${money(lastQuote.subtotal)}</b></div>
      <div class="price-row"><span>Extras</span><b>${money(lastQuote.extras)}</b></div>
      ${lastQuote.discount ? `<div class="price-row"><span>Descuento</span><b>−${money(lastQuote.discount)}</b></div>` : ''}
      <p class="price-total">${money(lastQuote.total)} <small>MXN</small></p>
      <small>Precio final, impuestos incluidos.</small>
      <ul>${lastQuote.included.map(item => `<li>${item}</li>`).join('')}</ul>`;
    $('.form-error').textContent = '';
    return true;
  } catch (error) {
    $('.form-error').textContent = error.message;
    return false;
  }
}

function showStep() {
  $$('fieldset', form).forEach((fieldset, index) => { fieldset.hidden = index !== currentStep - 1; });
  $$('.steps span').forEach((item, index) => item.classList.toggle('active', index === currentStep - 1));
  $('#back').hidden = currentStep === 1;
  $('#next').hidden = currentStep === 4;
  $('#next').textContent = currentStep === 3 ? 'Confirmar reservación →' : 'Continuar →';
  $('.form-error').textContent = '';
}

form.addEventListener('change', renderQuote);
$('#back').addEventListener('click', () => { currentStep -= 1; showStep(); });
$('#next').addEventListener('click', () => {
  const currentFieldset = $(`fieldset[data-step="${currentStep}"]`);
  if (!currentFieldset.checkValidity()) {
    currentFieldset.querySelector(':invalid')?.focus();
    $('.form-error').textContent = 'Completa los campos obligatorios para continuar.';
    return;
  }
  if (currentStep < 3) {
    if (!renderQuote()) return;
    currentStep += 1;
    showStep();
    return;
  }
  try {
    const values = { ...formData(), babySeat: form.babySeat.checked };
    const reservation = {
      ...values, id: `DE-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`,
      pricing: calculateQuote(values), status: 'Pendiente de pago', createdAt: new Date().toISOString()
    };
    const reservations = storage.read('deReservations');
    reservations.push(reservation);
    storage.write('deReservations', reservations);
    currentStep = 4;
    showStep();
    const whatsapp = `Hola, mi reservación es ${reservation.id}. ${reservation.name}, ${reservation.date}, de ${reservation.origin} a ${reservation.destination}, ${reservation.passengers} pasajeros.`;
    $('#confirmation').innerHTML = `<div class="confirmation"><div class="checkmark">✓</div>
      <p class="eyebrow dark">RESERVACIÓN RECIBIDA</p><h2>¡Tu trayecto ya tiene rumbo!</h2>
      <p>Número de reservación</p><h3>${reservation.id}</h3>
      <p>${reservation.origin} → ${reservation.destination}<br>${reservation.date} · ${reservation.hour} · ${reservation.passengers} pasajeros<br><b>${money(reservation.pricing.total)} MXN</b> · Pendiente de pago</p>
      <a class="btn primary" target="_blank" rel="noopener" href="https://wa.me/529981234567?text=${encodeURIComponent(whatsapp)}">Confirmar por WhatsApp</a></div>`;
    showToast('Reservación guardada correctamente.');
  } catch (error) { $('.form-error').textContent = error.message; }
});

$('#quick').addEventListener('submit', event => {
  event.preventDefault();
  form.origin.value = event.currentTarget.origin.value;
  form.destination.value = event.currentTarget.destination.value;
  form.date.value = event.currentTarget.date.value;
  form.passengers.value = event.currentTarget.passengers.value;
  location.hash = 'cotizar';
  renderQuote();
});

document.addEventListener('click', event => {
  const link = event.target.closest('[data-destination]');
  if (!link) return;
  form.destination.value = link.dataset.destination;
  renderQuote();
});

$('#contactForm').addEventListener('submit', event => {
  event.preventDefault();
  const messages = storage.read('deMessages');
  messages.push({ ...Object.fromEntries(new FormData(event.currentTarget)), createdAt: new Date().toISOString() });
  try {
    storage.write('deMessages', messages);
    $('[role="status"]', event.currentTarget).textContent = 'Mensaje guardado. Te contactaremos muy pronto.';
    event.currentTarget.reset();
  } catch (error) { $('[role="status"]', event.currentTarget).textContent = error.message; }
});

if ('IntersectionObserver' in window) {
  const counterObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const element = entry.target;
    const end = Number(element.dataset.count);
    let value = 0;
    const timer = window.setInterval(() => {
      value += 1; element.textContent = value;
      if (value >= end) window.clearInterval(timer);
    }, end > 20 ? 14 : 100);
    counterObserver.unobserve(element);
  }));
  $$('[data-count]').forEach(element => counterObserver.observe(element));
}

// Barra activa, profundidad suave y movimiento vinculado al desplazamiento.
const navigation = $('.nav');
const navigationLinks = $$('#links a[href^="#"]');
const pageSections = navigationLinks
  .map(link => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);
let scrollFrame;

function updateMotion() {
  const scrollTop = window.scrollY;
  navigation.classList.toggle('is-scrolled', scrollTop > 45);

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && window.innerWidth > 900) {
    const heroProgress = Math.min(scrollTop, window.innerHeight);
    document.documentElement.style.setProperty('--hero-shift', `${heroProgress * 0.12}px`);
    document.documentElement.style.setProperty('--copy-shift', `${heroProgress * 0.07}px`);
    document.documentElement.style.setProperty('--card-shift', `${heroProgress * 0.035}px`);
  }

  let activeId = 'inicio';
  pageSections.forEach(section => {
    if (section.getBoundingClientRect().top <= 150) activeId = section.id;
  });
  navigationLinks.forEach(link => {
    link.classList.toggle('is-active', link.getAttribute('href') === `#${activeId}`);
  });
  scrollFrame = null;
}

window.addEventListener('scroll', () => {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateMotion);
}, { passive: true });
updateMotion();

// Transición breve al cambiar el vehículo de la flotilla.
$$('[data-fleet]').forEach(button => button.addEventListener('click', () => {
  const card = $('#fleetCard');
  card.classList.add('is-changing');
  window.setTimeout(() => card.classList.remove('is-changing'), 220);
}));

// Inclinación sutil de tarjetas con puntero; se desactiva en pantallas táctiles.
if (window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  $$('.service, .test-grid blockquote').forEach(card => {
    card.addEventListener('pointermove', event => {
      const bounds = card.getBoundingClientRect();
      const rotateX = ((event.clientY - bounds.top) / bounds.height - 0.5) * -3;
      const rotateY = ((event.clientX - bounds.left) / bounds.width - 0.5) * 3;
      card.style.transform = `translateY(-6px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}
