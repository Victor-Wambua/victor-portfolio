'use strict';

const SITE_NAME = 'Victor Nthiwa';
const BASE_TITLE = 'Victor Nthiwa | Salesforce, payments and web consultant';
const CONTACT_EMAIL = 'victorwambua004@gmail.com';

// Web app URL from apps-script/contact-form (see its README). While this is empty,
// the form falls back to opening the visitor's email app.
const FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwZnBygFFC7xSFwwClb_jfUiANxvWh7pvIp_lqLIt_1iWh7MGqo_FxOUI6-eIdnJD6SaQ/exec';

const pages = Array.from(document.querySelectorAll('[data-page]'));
const routes = new Set(pages.map(function (page) { return page.dataset.page; }));
const navLinks = Array.from(document.querySelectorAll('.site-nav [data-route]'));
const menuBtn = document.querySelector('.menu-btn');
const siteNav = document.querySelector('#site-nav');
const desktopNav = window.matchMedia('(min-width: 720px)');

const routeLabels = {};
navLinks.forEach(function (link) { routeLabels[link.dataset.route] = link.textContent.trim(); });



/* mobile menu */

function setMenu(open) {
  siteNav.classList.toggle('is-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
}

if (menuBtn && siteNav) {
  menuBtn.addEventListener('click', function () {
    setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuBtn.focus();
    }
  });

  document.addEventListener('click', function (event) {
    const isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
    if (isOpen && !siteNav.contains(event.target) && !menuBtn.contains(event.target)) setMenu(false);
  });

  desktopNav.addEventListener('change', function () { setMenu(false); });
}



/* profile contact details (collapsed on small screens) */

const profile = document.querySelector('.profile');
const profileToggle = document.querySelector('.profile__toggle');

if (profile && profileToggle) {
  profileToggle.addEventListener('click', function () {
    const open = profile.classList.toggle('is-open');
    profileToggle.setAttribute('aria-expanded', String(open));
  });
}



/* sections: each is a real link (#home, #services, ...) so they can be shared and the back button works.
   Old links from the earlier layout still land in the right place. */

const legacyRoutes = {
  projects: { route: 'work' },
  experience: { route: 'about', anchor: 'career-title' },
  impact: { route: 'about', anchor: 'impact-title' },
  skills: { route: 'about', anchor: 'skills-title' }
};

function resolveRoute(name) {
  if (routes.has(name)) return { route: name };
  return legacyRoutes[name] || null;
}

function scrollToAnchor(id) {
  const target = document.getElementById(id);
  if (!target) return;
  target.setAttribute('tabindex', '-1');
  target.scrollIntoView({ block: 'start' });
  target.focus({ preventScroll: true });
}

function showPage(name, moveFocus) {
  pages.forEach(function (page) {
    page.classList.toggle('is-active', page.dataset.page === name);
  });

  navLinks.forEach(function (link) {
    if (link.dataset.route === name) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  document.title = name === 'home' ? BASE_TITLE : routeLabels[name] + ' | ' + SITE_NAME;

  window.scrollTo(0, 0);

  if (moveFocus) {
    const title = document.querySelector('[data-page="' + name + '"] .page-title');
    if (title) title.focus({ preventScroll: true });
  }
}

window.addEventListener('hashchange', function () {
  const target = resolveRoute(window.location.hash.slice(1));
  if (!target) return;
  setMenu(false);
  showPage(target.route, !target.anchor);
  if (target.anchor) scrollToAnchor(target.anchor);
});

const initialTarget = resolveRoute(window.location.hash.slice(1)) || { route: 'home' };
showPage(initialTarget.route, false);
if (initialTarget.anchor) scrollToAnchor(initialTarget.anchor);



/* contact form: validate on submit, then on blur; say what to do; clear errors as soon as they are fixed.
   A valid message is posted to the Apps Script endpoint, which emails it to the owner. If the endpoint
   is not set or cannot be reached, the visitor's email app opens with the text pre-filled instead. */

const form = document.querySelector('[data-form]');

if (form) {
  const summary = form.querySelector('[data-form-summary]');
  const status = form.querySelector('[data-form-status]');
  const note = form.querySelector('[data-form-note]');

  // keep the note truthful until the endpoint is deployed
  if (note && !FORM_ENDPOINT) {
    note.textContent = 'This opens your email app with the message pre-filled. Nothing is sent from this page, and nothing is stored.';
  }
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const rules = {
    fullname: function (value) {
      return value.trim() ? '' : 'Enter your full name.';
    },
    email: function (value) {
      return EMAIL_PATTERN.test(value.trim()) ? '' : 'Enter an email address like name@example.com.';
    },
    topic: function (value) {
      return value ? '' : 'Choose the closest match, or Something else.';
    },
    message: function (value) {
      return value.trim().length >= 20 ? '' : 'Write a message of at least 20 characters so there is enough context.';
    }
  };

  const fields = Array.from(form.querySelectorAll('.field')).map(function (wrap) {
    return {
      wrap: wrap,
      input: wrap.querySelector('.control'),
      message: wrap.querySelector('.field__error span')
    };
  });

  let attempted = false;

  function setError(field, text) {
    field.wrap.classList.toggle('has-error', Boolean(text));
    field.input.setAttribute('aria-invalid', text ? 'true' : 'false');
    field.message.textContent = text;
  }

  function check(field) {
    const text = rules[field.input.name](field.input.value);
    setError(field, text);
    return text;
  }

  function renderSummary(problems) {
    if (!problems.length) {
      summary.hidden = true;
      summary.textContent = '';
      return;
    }

    const items = problems.map(function (problem) {
      return '<li><a href="#' + problem.id + '">' + problem.text + '</a></li>';
    }).join('');

    summary.innerHTML =
      '<div class="sv-alert sv-alert--error">' +
        '<svg class="icon" aria-hidden="true"><use href="#icon-alert"></use></svg>' +
        '<div><strong class="sv-alert__title">There is a problem</strong>' +
        '<p>' + (problems.length === 1 ? 'One entry needs fixing.' : problems.length + ' entries need fixing.') + '</p>' +
        '<ul>' + items + '</ul></div>' +
      '</div>';
    summary.hidden = false;
  }

  function currentProblems() {
    return fields.filter(function (field) {
      return field.wrap.classList.contains('has-error');
    }).map(function (field) {
      return { id: field.input.id, text: field.message.textContent };
    });
  }

  fields.forEach(function (field) {
    field.input.addEventListener('blur', function () {
      if (attempted) {
        check(field);
        renderSummary(currentProblems());
      }
    });

    field.input.addEventListener('input', function () {
      if (field.wrap.classList.contains('has-error') && !rules[field.input.name](field.input.value)) {
        setError(field, '');
        renderSummary(currentProblems());
      }
    });
  });

  summary.addEventListener('click', function (event) {
    const link = event.target.closest('a');
    if (!link) return;
    event.preventDefault();
    const target = document.getElementById(link.getAttribute('href').slice(1));
    if (target) target.focus();
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    attempted = true;
    status.textContent = '';

    const failed = fields.filter(function (field) { return check(field); });
    renderSummary(currentProblems());

    if (failed.length) {
      summary.focus();
      return;
    }

    const name = form.elements.fullname.value.trim();
    const email = form.elements.email.value.trim();
    const topic = form.elements.topic.value;
    const message = form.elements.message.value.trim();

    function alertHtml(kind, icon, title, html) {
      return '<div class="sv-alert sv-alert--' + kind + '">' +
        '<svg class="icon" aria-hidden="true"><use href="#icon-' + icon + '"></use></svg>' +
        '<div><strong class="sv-alert__title">' + title + '</strong>' + html + '</div></div>';
    }

    function openMailApp(note) {
      const subject = encodeURIComponent('Enquiry: ' + topic + ' (from ' + name + ')');
      const body = encodeURIComponent(message + '\n\nTopic: ' + topic + '\n' + name + ' (' + email + ')');
      status.innerHTML = alertHtml('success', 'check', 'Opening your email app',
        note + 'If nothing opens, write to <a href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + '</a>. Your message has been kept here.');
      window.location.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + subject + '&body=' + body;
    }

    if (!FORM_ENDPOINT) {
      openMailApp('');
      return;
    }

    const submitBtn = form.querySelector('[type="submit"]');
    const idleLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';
    status.innerHTML = alertHtml('success', 'check', 'Sending your message', '');

    // text/plain keeps this a simple request, so the browser sends no CORS preflight to Apps Script
    fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        topic: topic,
        fullname: name,
        email: email,
        message: message,
        website: form.elements.website.value,
        elapsed: Math.round(performance.now())
      })
    })
      .then(function (response) { return response.json(); })
      .then(function (result) {
        if (!result.ok) {
          const reasons = {
            limit: 'You have sent several messages recently. Please try again later, or write to ',
            fast: 'That was very quick. Please wait a few seconds and send it again, or write to ',
            links: 'Please remove the extra links from your message (one is fine), or write to '
          };
          status.innerHTML = alertHtml('error', 'alert', 'Message not sent',
            (reasons[result.reason] || 'Your message was not sent. Please write to ') +
            '<a href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + '</a>. What you typed is still here.');
          return;
        }
        form.reset();
        attempted = false;
        fields.forEach(function (field) { setError(field, ''); });
        status.innerHTML = alertHtml('success', 'check', 'Message sent',
          'Thank you, ' + name.replace(/[<>&"]/g, '') + '. I will reply to ' + email.replace(/[<>&"]/g, '') + '.');
      })
      .catch(function () {
        status.innerHTML = alertHtml('error', 'alert', 'Message not sent',
          'The message could not be delivered from this page. Please write to <a href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + '</a>. What you typed is still here.');
      })
      .then(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = idleLabel;
      });
  });
}



/* jump links: scroll to a heading on the current page without changing the #route */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

document.addEventListener('click', function (event) {
  const button = event.target.closest('[data-jump]');
  if (!button) return;
  const target = document.getElementById(button.dataset.jump);
  if (!target) return;
  target.setAttribute('tabindex', '-1');
  target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  target.focus({ preventScroll: true });
});



/* back to top: appears after about a screen and a half of scrolling */

const toTop = document.querySelector('.to-top');

if (toTop) {
  const updateToTop = function () { toTop.hidden = window.scrollY < window.innerHeight * 1.5; };

  window.addEventListener('scroll', updateToTop, { passive: true });

  toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    const title = document.querySelector('.page.is-active .page-title');
    if (title) title.focus({ preventScroll: true });
  });

  updateToTop();
}



/* footer year */

const yearEl = document.querySelector('[data-current-year]');
if (yearEl) yearEl.textContent = new Date().getFullYear();
