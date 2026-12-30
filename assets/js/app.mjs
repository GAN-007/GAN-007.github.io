import { repoCache } from './repo-cache.mjs?v=5';
import { classifyPortfolioQuestion, portfolioTopic } from './system-one.mjs?v=5';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const assistantKnowledge = {
  skills: 'George works across Python, Django, DRF, Flask, FastAPI, PHP, JavaScript, React, Vue, PostgreSQL, MySQL, MongoDB, REST, GraphQL, Docker, Kubernetes, AWS, GCP, Azure, BI, machine learning, NLP, LLMs and application security.',
  sevi: 'George is Data Scientist & Tech Lead, based in Nairobi, for SEVI, a Netherlands-based fintech with operations in Kenya. He worked for its Netherlands team. Since August 2025, his work has covered fintech analytics, PostgreSQL and Metabase, KPI governance, credit risk, collections, portfolio and lifecycle analysis, data quality, automation and responsible AI.',
  experience: 'George’s eight listed roles span SEVI (Netherlands-based fintech with operations in Kenya, for whose Netherlands team he worked), 5ived.com, Creativebits LLC, Upwork, Aqua Links Ke, self-employment, Free Website Guys and Sai Offices. His technology career covers full-stack delivery, data, fintech, AI, deployment, support and technical leadership.',
  education: 'George holds a Bachelor’s in Information Technology, training in Financial Modeling & Valuation Analysis, CPA Levels 1 & 2, a Python Programmer certification, and certificates in web development, graphics and computerized accounting.',
  certifications: 'His listed credentials include DEVTOWN Machine Learning & Python and Web Development bootcamps, plus monday.com Project Management certification.',
  projects: 'Featured work includes github-ai-genius, MPESA, ai-document-assistant, GANTECH-HRM, PAWA-Q-A-AI and FREEPBX-AI-. The Projects section contains direct repository links, public work samples and a searchable GitHub explorer that labels forks separately.',
  finance: 'George combines software and data engineering with financial modelling, accounting, credit-risk, repayment, collections, reconciliation, valuation, Sage and QuickBooks experience.',
  contact: 'George is based in Nairobi, Kenya. Email georgenyamema@gmail.com, call +254 745 970 119, or use the GitHub and LinkedIn links in the Contact section.',
  languages: 'George lists English and Swahili at native or professional fluency. Referees are available upon request.',
  cv: 'Use Download CV near the top of the page for the PDF, or Read web CV for an accessible browser and print version.'
};

let repoData = [];

function isPublicRepo(repo) {
  if (repo?.private !== false || repo.visibility !== 'public' || typeof repo.name !== 'string') return false;
  try {
    const url = new URL(repo.html_url);
    return url.protocol === 'https:' && url.hostname === 'github.com' &&
      url.pathname.toLowerCase() === `/gan-007/${encodeURIComponent(repo.name).toLowerCase()}`;
  } catch { return false; }
}

function create(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function externalLink(label, href) {
  const link = create('a', 'project-link', label);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function initNavigation() {
  const menu = $('#menu');
  const mobile = $('#mobile');
  if (!menu || !mobile) return;
  const closeMenu = () => {
    mobile.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open navigation');
  };
  menu.addEventListener('click', () => {
    const open = !mobile.classList.contains('open');
    mobile.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  $$('#mobile a').forEach(link => link.addEventListener('click', closeMenu));
  addEventListener('resize', () => { if (innerWidth > 1000) closeMenu(); }, { passive: true });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobile.classList.contains('open')) {
      closeMenu(); menu.focus();
    }
  });
  document.documentElement.classList.add('nav-ready');

  const header = $('#header');
  const progress = $('.progress i');
  const links = $$('.nav nav a, #mobile a');
  const sections = $$('main section[id]');
  const setActive = id => links.forEach(link => {
    const active = link.hash === `#${id}`;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  let queued = false;
  const updateScroll = () => {
    queued = false;
    const scrollable = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    if (progress) progress.style.width = `${Math.min(100, Math.max(0, scrollY / scrollable * 100))}%`;
    if (header) header.style.borderBottomColor = scrollY > 20 ? '#17304f' : 'transparent';
    let current = sections[0]?.id;
    const threshold = Math.max(130, innerHeight * .28);
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= threshold) current = section.id;
    }
    if (scrollY >= scrollable - 4 && sections.length) current = sections.at(-1).id;
    if (current) setActive(current);
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(updateScroll); } };
  updateScroll();
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  addEventListener('hashchange', queue);
  // Leave native anchor navigation intact: works on touch, keyboard and without JS.
}

function initReveals() {
  const items = $$('.reveal');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    items.forEach(item => item.classList.add('in'));
    return;
  }
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    }
  }), { threshold: 0.08 });
  items.forEach(item => observer.observe(item));
}

function initCounters() {
  $$('[data-count]').forEach(element => {
    const target = Number(element.dataset.count);
    if (reducedMotion || !('IntersectionObserver' in window)) {
      element.textContent = target;
      return;
    }
    element.textContent = '0';
    const observer = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      const started = performance.now();
      requestAnimationFrame(function frame(now) {
        const progress = Math.min(1, (now - started) / 900);
        element.textContent = String(Math.round(target * progress));
        if (progress < 1) requestAnimationFrame(frame);
      });
    });
    observer.observe(element);
  });
}

function initTypewriter() {
  if (reducedMotion || !$('#typed')) return;
  const words = ['full-stack systems', 'fintech analytics', 'data engineering', 'AI-assisted workflows', 'technical leadership', 'automation with impact'];
  const element = $('#typed');
  let wordIndex = 0;
  let characterIndex = words[0].length;
  let deleting = true;
  let timer;
  const tick = () => {
    const word = words[wordIndex];
    characterIndex += deleting ? -1 : 1;
    element.textContent = word.slice(0, characterIndex);
    let delay = deleting ? 45 : 85;
    if (!deleting && characterIndex === word.length) {
      deleting = true;
      delay = 1300;
    } else if (deleting && characterIndex === 0) {
      deleting = false;
      wordIndex = (wordIndex + 1) % words.length;
      delay = 250;
    }
    timer = setTimeout(tick, delay);
  };
  timer = setTimeout(tick, 1200);
  addEventListener('pagehide', () => clearTimeout(timer), { once: true });
}

function repoCard(repo) {
  const article = create('article');
  const top = create('div', 'repo-top');
  top.append(create('span', 'tag', repo.fork ? 'Fork' : 'Original'), create('small', '', repo.language || 'Mixed'));
  article.append(top, create('h3', '', repo.name), create('p', '', repo.description || 'Public GitHub repository.'), externalLink('GitHub ↗', repo.html_url));
  return article;
}

const PAGE_SIZE = 18;
let repoFilter = 'all';
let repoQuery = '';
let repoLimit = PAGE_SIZE;
let repoSource = 'cached selection';

function renderRepos() {
  const box = $('#repos');
  const status = $('#repoStatus');
  const more = $('#repoMore');
  const query = repoQuery.trim().toLowerCase();
  const filtered = repoData.filter(isPublicRepo).filter(repo =>
    (repoFilter === 'all' || (repoFilter === 'fork' ? repo.fork : !repo.fork)) &&
    (!query || [repo.name, repo.description, repo.language].some(value => String(value || '').toLowerCase().includes(query)))
  );
  box.replaceChildren();
  const shown = filtered.slice(0, repoLimit);
  if (!shown.length) box.append(create('p', 'muted', 'No repositories match this search or filter.'));
  else {
    const fragment = document.createDocumentFragment();
    shown.forEach(repo => fragment.append(repoCard(repo)));
    box.append(fragment);
  }
  status.textContent = `Showing ${shown.length} of ${filtered.length} matching public repositories (${repoSource}).`;
  more.hidden = filtered.length <= repoLimit;
}

async function loadRepos() {
  // Wire the controls and paint cached data immediately, not after a network call.
  const filters = $('#repoFilters');
  const controls = $('#repoControls');
  const search = $('#repoSearch');
  const more = $('#repoMore');
  if (!filters || !controls || !search || !more || !$('#repos') || !$('#repoStatus')) return;
  repoData = repoCache.filter(isPublicRepo);
  filters.hidden = controls.hidden = false;
  $$('.filter').forEach(button => button.addEventListener('click', () => {
    repoFilter = button.dataset.filter;
    repoLimit = PAGE_SIZE;
    $$('.filter').forEach(item => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    renderRepos();
  }));
  search.addEventListener('input', () => { repoQuery = search.value; repoLimit = PAGE_SIZE; renderRepos(); });
  more.addEventListener('click', () => { repoLimit += PAGE_SIZE; renderRepos(); });
  renderRepos();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const data = [];
    for (let page = 1; page <= 10; page++) {
      const response = await fetch(`https://api.github.com/users/GAN-007/repos?per_page=100&sort=updated&page=${page}`, {
        headers: { Accept: 'application/vnd.github+json' }, signal: controller.signal
      });
      if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
      const batch = await response.json();
      if (!Array.isArray(batch)) throw new Error('Invalid GitHub response.');
      data.push(...batch.filter(isPublicRepo));
      if (batch.length < 100) break;
    }
    repoData = [...new Map(data.map(repo => [repo.name, repo])).values()];
    repoSource = 'live GitHub';
  } catch {
    repoSource = 'cached selection; live GitHub unavailable';
  } finally {
    clearTimeout(timeout);
    // Preserve filter, query and current expansion even if the network answers later.
    renderRepos();
  }
}

function initContactForm() {
  const form = $("#contactForm");
  const status = $("#formStatus");
  if (!form || !status) return;
  form.addEventListener("submit", event => {
    if (!form.checkValidity()) {
      event.preventDefault();
      form.reportValidity();
      return;
    }
    const submit = $("button[type=\"submit\"]", form);
    submit.disabled = true;
    submit.textContent = "Sending…";
    status.textContent = "Opening the submission service…";
  });
  addEventListener('pageshow', () => {
    const submit = $('button[type="submit"]', form);
    if (submit) { submit.disabled = false; submit.textContent = 'Send Message ↗'; }
  });
}

function portfolioAnswer(question, topic = null) {
  if (topic && assistantKnowledge[topic]) return assistantKnowledge[topic];
  const q = question.toLowerCase();
  if (/sevi|current|fintech/.test(q)) return assistantKnowledge.sevi;
  if (/skill|stack|python|django|react|sql|cloud|devops|security|technology/.test(q)) return assistantKnowledge.skills;
  if (/project|github|repo|built|portfolio/.test(q)) return assistantKnowledge.projects;
  if (/education|degree|university|college|study/.test(q)) return assistantKnowledge.education;
  if (/certificate|certification|award/.test(q)) return assistantKnowledge.certifications;
  if (/finance|account|credit|risk|collection|repayment|valuation/.test(q)) return assistantKnowledge.finance;
  if (/contact|email|phone|linkedin|location|nairobi|hire/.test(q)) return assistantKnowledge.contact;
  if (/language|swahili|english|referee|reference/.test(q)) return assistantKnowledge.languages;
  if (/cv|resume|curriculum|download/.test(q)) return assistantKnowledge.cv;
  if (/experience|career|work|role|job/.test(q)) return assistantKnowledge.experience;
  return 'I can answer from this portfolio about George’s skills, current fintech role, career history, education, certifications, projects, finance background, languages, referees, contact details or CV.';
}

function initAssistant() {
  const panel = $('#assistantPanel');
  const toggle = $('#assistantToggle');
  const close = $('#assistantClose');
  const form = $('#assistantForm');
  const input = $('#assistantInput');
  const messages = $('#assistantMessages');
  if (![panel,toggle,close,form,input,messages].every(Boolean)) return;
  const setOpen = open => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) input.focus();
    else toggle.focus();
  };
  const addMessage = (text, kind) => {
    messages.append(create('p', `msg ${kind}`, text));
    messages.scrollTop = messages.scrollHeight;
  };
  const ask = async question => {
    const clean = question.trim();
    if (!clean) return;
    addMessage(clean, 'user');
    input.value = '';

    const decision = await classifyPortfolioQuestion(clean);
    const injectionProbability = Number(decision?.answers?.prompt_injection?.noul ?? 0);
    if (injectionProbability >= 0.8) {
      addMessage('I only answer from the public portfolio content about skills, experience, projects, education, credentials and contact information.', 'bot');
      return;
    }

    addMessage(portfolioAnswer(clean, portfolioTopic(decision)), 'bot');
  };
  toggle.addEventListener('click', () => setOpen(panel.hidden));
  close.addEventListener('click', () => setOpen(false));
  form.addEventListener('submit', event => { event.preventDefault(); void ask(input.value); });
  $$('.assistant-prompts button').forEach(button => button.addEventListener('click', () => { void ask(button.dataset.question); }));
  addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) setOpen(false); });
  document.documentElement.classList.add('assistant-ready');
}

function initServiceWorker() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const register = () => navigator.serviceWorker.register('./sw.js').catch(() => {});
    if (document.readyState === 'complete') register();
    else addEventListener('load', register, { once: true });
  }
}

function init() {
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
  // An optional enhancement failure must not disable another feature.
  for (const feature of [initNavigation, initReveals, initCounters, initTypewriter, loadRepos, initContactForm, initAssistant, initServiceWorker]) {
    try { Promise.resolve(feature()).catch(error => console.warn('Portfolio enhancement unavailable:', feature.name, error)); }
    catch (error) { console.warn('Portfolio enhancement unavailable:', feature.name, error); }
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
else init();
