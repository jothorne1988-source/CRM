import { demoUsers, initialJobs, pipelineStages } from './data.js';

const STORAGE_KEY = 'helioflow-state-v1';

const state = {
  currentUser: null,
  jobs: [...initialJobs],
  segment: 'All',
  mapAddress: 'Los Angeles, CA',
  aiLog: [
    {
      from: 'ai',
      text:
        'Welcome to HelioFlow. I can analyze your pipeline, suggest solar array layouts, and craft outreach scripts. Ask me anything.'
    }
  ]
};

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.currentUser) {
      state.currentUser = saved.currentUser;
    }
    if (Array.isArray(saved.jobs)) {
      state.jobs = saved.jobs;
    }
    if (saved.segment) {
      state.segment = saved.segment;
    }
    if (saved.mapAddress) {
      state.mapAddress = saved.mapAddress;
    }
    if (Array.isArray(saved.aiLog) && saved.aiLog.length) {
      state.aiLog = saved.aiLog;
    }
  } catch (err) {
    console.error('Unable to load saved state', err);
  }
}

function persistState() {
  const payload = {
    currentUser: state.currentUser,
    jobs: state.jobs,
    segment: state.segment,
    mapAddress: state.mapAddress,
    aiLog: state.aiLog
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

if (typeof window === 'undefined' || typeof document === 'undefined') {
  const message = [
    'HelioFlow CRM is a browser-based single page app.',
    'Open index.html in a browser or run `npx serve .` to preview locally.'
  ].join(' ');
  console.log(message);
  if (typeof process !== 'undefined' && typeof process.exit === 'function') {
    process.exit(0);
  }
}

loadState();

const root = document.getElementById('app');

function render() {
  if (!state.currentUser) {
    renderLogin();
  } else {
    renderCRM();
  }
}

function renderLogin() {
  root.innerHTML = `
    <section class="auth-card">
      <div class="auth-grid">
        <div class="auth-intro">
          <h1>HelioFlow CRM</h1>
          <p>
            Close more solar opportunities with a workspace designed for the full
            lifecycle — from quoting and AI-assisted proposals to design handoff
            and installation oversight.
          </p>
          <div class="metric-card">
            <small>Built-in superpowers</small>
            <ul>
              <li>AI co-pilot for proposals & follow-ups</li>
              <li>Google Maps array sketching</li>
              <li>WhatsApp-ready outreach</li>
            </ul>
          </div>
        </div>
        <form class="login-panel" id="login-form">
          <h2>Log in to your workspace</h2>
          <label>
            Team member
            <select name="email" required>
              ${demoUsers
                .map(
                  (user) =>
                    `<option value="${user.email}">${user.name} — ${user.role}</option>`
                )
                .join('')}
            </select>
          </label>
          <label>
            Password
            <input type="password" name="password" placeholder="Enter demo password" required />
          </label>
          <button class="button-primary" type="submit">Access HelioFlow</button>
          <small>Demo passwords: sun123 · design123 · install!</small>
        </form>
      </div>
    </section>
  `;

  const form = document.getElementById('login-form');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const email = formData.get('email');
    const password = formData.get('password');
    const user = demoUsers.find((demo) => demo.email === email && demo.password === password);
    if (!user) {
      alert('Incorrect password for the selected user.');
      return;
    }
    state.currentUser = {
      email: user.email,
      name: user.name,
      role: user.role,
      territory: user.territory,
      avatarColor: user.avatarColor
    };
    persistState();
    render();
  });
}

function getFilteredJobs() {
  if (state.segment === 'All') return state.jobs;
  return state.jobs.filter((job) => job.type === state.segment);
}

function computeMetrics(jobs) {
  const totalValue = jobs.reduce((sum, job) => sum + Number(job.value || 0), 0);
  const installs = jobs.filter((job) => job.stage === 'Install').length;
  const avgKw = jobs.length ? jobs.reduce((sum, job) => sum + Number(job.kw || 0), 0) / jobs.length : 0;
  const weightedWin = jobs.reduce((sum, job) => {
    const weight = getStageWeight(job.stage);
    return sum + weight;
  }, 0);
  const probability = jobs.length ? Math.round((weightedWin / jobs.length) * 100) : 0;
  return {
    totalValue,
    installs,
    avgKw,
    probability
  };
}

function getStageWeight(stage) {
  switch (stage) {
    case 'Sale':
      return 0.35;
    case 'Design':
      return 0.55;
    case 'Install':
      return 0.85;
    case 'Complete':
      return 0.98;
    default:
      return 0.3;
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: value >= 100000 ? 0 : 2
  }).format(value);
}

function renderCRM() {
  const filteredJobs = getFilteredJobs();
  const metrics = computeMetrics(filteredJobs);

  root.innerHTML = `
    <div class="crm-shell">
      <aside class="sidebar">
        <div class="topbar">
          <h2>HelioFlow</h2>
          <button class="button-ghost" id="logout-btn">Log out</button>
        </div>
        <div class="user-card">
          <div style="display:flex;align-items:center;gap:16px;">
            <div style="width:52px;height:52px;border-radius:16px;background:${state.currentUser.avatarColor};display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;color:#13212d;">
              ${state.currentUser.name
                .split(' ')
                .map((part) => part[0])
                .join('')}
            </div>
            <div>
              <h3>${state.currentUser.name}</h3>
              <div class="tag">${state.currentUser.role}</div>
              <small>${state.currentUser.territory}</small>
            </div>
          </div>
        </div>
        <div class="segment-switch">
          <h3 style="margin:0;font-size:16px;">Segment focus</h3>
          ${['All', 'Commercial', 'Domestic']
            .map(
              (segment) => `
                <button class="${segment === state.segment ? 'active' : ''}" data-segment="${segment}">
                  ${segment}
                </button>
              `
            )
            .join('')}
        </div>
        <div class="panel" style="gap:12px;">
          <h3>Quick links</h3>
          <button class="button-ghost" id="load-commercial">Load commercial focus</button>
          <button class="button-ghost" id="load-domestic">Load residential focus</button>
          <button class="button-ghost" id="reset-demo">Reset demo data</button>
        </div>
      </aside>
      <main class="main">
        <header class="topbar">
          <div>
            <h1>Pipeline overview</h1>
            <p style="color:var(--muted);margin:8px 0 0;">Track every job from signed deal to completed install.</p>
          </div>
          <button class="button-primary" id="new-job-toggle">New solar opportunity</button>
        </header>
        <section class="metrics-grid">
          <article class="metric-card">
            <small>Total pipeline value</small>
            <h3>${formatCurrency(metrics.totalValue)}</h3>
            <small>${filteredJobs.length} active deals</small>
          </article>
          <article class="metric-card">
            <small>Active installs</small>
            <h3>${metrics.installs}</h3>
            <small>Live crews on site</small>
          </article>
          <article class="metric-card">
            <small>Average system size</small>
            <h3>${metrics.avgKw.toFixed(1)} kW</h3>
            <small>Across current focus</small>
          </article>
          <article class="metric-card">
            <small>Win probability</small>
            <h3>${metrics.probability}%</h3>
            <small>Weighted by stage</small>
          </article>
        </section>
        <section class="panel job-form" id="job-form" style="display:none;">
          <h3>Create solar opportunity</h3>
          <form id="create-job-form" class="job-form">
            <label>
              Project name
              <input name="name" required placeholder="e.g. Seaside Lofts" />
            </label>
            <label>
              Customer / Owner
              <input name="customer" required placeholder="Client name" />
            </label>
            <label>
              Segment
              <select name="type">
                <option value="Commercial">Commercial</option>
                <option value="Domestic">Domestic</option>
              </select>
            </label>
            <label>
              System size (kW)
              <input type="number" name="kw" min="1" step="0.1" required />
            </label>
            <label>
              Contract value (USD)
              <input type="number" name="value" min="0" step="100" required />
            </label>
            <label>
              Site location
              <input name="location" required placeholder="City, State" />
            </label>
            <label>
              Site contact (WhatsApp)
              <input name="contact" placeholder="+15551234567" />
            </label>
            <div style="display:flex;gap:12px;">
              <button type="submit" class="button-primary">Add to pipeline</button>
              <button type="button" class="button-ghost" id="cancel-job">Cancel</button>
            </div>
          </form>
        </section>
        <section class="pipeline-board">
          ${pipelineStages
            .map((stage) => {
              const jobs = filteredJobs.filter((job) => job.stage === stage);
              return `
                <div class="pipeline-column" data-stage="${stage}">
                  <h3>${stage}</h3>
                  ${jobs
                    .map(
                      (job) => `
                        <article class="job-card" data-job-id="${job.id}">
                          <header style="display:flex;justify-content:space-between;align-items:center;">
                            <strong>${job.name}</strong>
                            <span class="tag">${job.type}</span>
                          </header>
                          <div>${job.customer}</div>
                          <div style="color:var(--muted);font-size:14px;">${job.kw} kW · ${formatCurrency(job.value)}</div>
                          <div style="font-size:13px;opacity:0.8;">${job.location}</div>
                          <footer>
                            <select class="job-stage" data-job-id="${job.id}">
                              ${pipelineStages
                                .map(
                                  (option) =>
                                    `<option value="${option}" ${option === job.stage ? 'selected' : ''}>${option}</option>`
                                )
                                .join('')}
                            </select>
                            <button class="button-ghost" data-assign="${job.id}">AI brief</button>
                          </footer>
                        </article>
                      `
                    )
                    .join('')}
                </div>
              `;
            })
            .join('')}
        </section>
        <section class="split-panels">
          <article class="panel">
            <h3>Google Maps array designer</h3>
            <p style="color:var(--muted);margin:0;">Search an address and switch to satellite for layout planning. Exported coordinates can be handed to CAD.</p>
            <form id="map-form" class="job-form">
              <label>
                Site address
                <input name="address" value="${state.mapAddress}" placeholder="123 Solar Ave, Phoenix" />
              </label>
              <button class="button-primary" type="submit">Update map</button>
            </form>
            <iframe
              class="map-frame"
              src="https://maps.google.com/maps?q=${encodeURIComponent(state.mapAddress)}&t=k&z=19&ie=UTF8&iwloc=&output=embed"
              allowfullscreen=""
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
            ></iframe>
          </article>
          <article class="panel">
            <h3>AI proposal co-pilot</h3>
            <div class="chat-log" id="chat-log">
              ${state.aiLog
                .map(
                  (message) => `
                    <div class="chat-message ${message.from}">
                      <strong>${message.from === 'ai' ? 'Helio AI' : state.currentUser.name}:</strong>
                      <div>${message.text}</div>
                    </div>
                  `
                )
                .join('')}
            </div>
            <form id="ai-form" class="job-form">
              <label>
                Prompt Helio AI
                <textarea name="prompt" placeholder="Ask for a follow-up script, financial summary, or design brief" required></textarea>
              </label>
              <button class="button-primary" type="submit">Generate insight</button>
            </form>
          </article>
          <article class="panel">
            <h3>WhatsApp outreach</h3>
            <p style="color:var(--muted);margin:0;">Craft a message and launch WhatsApp with one tap.</p>
            <form id="whatsapp-form" class="whatsapp-form">
              <input name="number" placeholder="Recipient number e.g. +15551234567" />
              <textarea name="message" placeholder="Message to send" required>Hi there! I wanted to share the latest solar layout preview. Let me know a good time to review the proposal.</textarea>
              <button type="submit" class="button-primary">Open in WhatsApp</button>
            </form>
            <div style="color:var(--muted);font-size:12px;">
              Tip: This opens web.whatsapp.com or the WhatsApp desktop app with your message pre-filled.
            </div>
          </article>
        </section>
      </main>
    </div>
  `;

  attachCRMEvents();
}

function attachCRMEvents() {
  document.querySelectorAll('.segment-switch button').forEach((button) => {
    button.addEventListener('click', () => {
      state.segment = button.dataset.segment;
      persistState();
      render();
    });
  });

  const logoutBtn = document.getElementById('logout-btn');
  logoutBtn.addEventListener('click', () => {
    state.currentUser = null;
    persistState();
    render();
  });

  document.getElementById('load-commercial').addEventListener('click', () => {
    state.segment = 'Commercial';
    persistState();
    render();
  });
  document.getElementById('load-domestic').addEventListener('click', () => {
    state.segment = 'Domestic';
    persistState();
    render();
  });
  document.getElementById('reset-demo').addEventListener('click', () => {
    state.jobs = [...initialJobs];
    state.segment = 'All';
    state.aiLog = state.aiLog.slice(0, 1);
    persistState();
    render();
  });

  const toggleButton = document.getElementById('new-job-toggle');
  const jobFormPanel = document.getElementById('job-form');
  toggleButton.addEventListener('click', () => {
    jobFormPanel.style.display = jobFormPanel.style.display === 'none' ? 'grid' : 'none';
  });

  document.getElementById('cancel-job').addEventListener('click', () => {
    jobFormPanel.style.display = 'none';
  });

  const createJobForm = document.getElementById('create-job-form');
  createJobForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(createJobForm);
    const newJob = {
      id: `JOB-${Math.floor(Math.random() * 9000 + 1000)}`,
      name: formData.get('name'),
      customer: formData.get('customer'),
      type: formData.get('type'),
      kw: Number(formData.get('kw')),
      value: Number(formData.get('value')),
      location: formData.get('location'),
      contact: formData.get('contact') || '',
      stage: 'Sale'
    };
    state.jobs = [newJob, ...state.jobs];
    jobFormPanel.style.display = 'none';
    createJobForm.reset();
    persistState();
    render();
  });

  document.querySelectorAll('.job-stage').forEach((select) => {
    select.addEventListener('change', () => {
      const jobId = select.dataset.jobId;
      const job = state.jobs.find((item) => item.id === jobId);
      if (!job) return;
      job.stage = select.value;
      persistState();
      render();
    });
  });

  document.querySelectorAll('[data-assign]').forEach((button) => {
    button.addEventListener('click', () => {
      const jobId = button.dataset.assign;
      const job = state.jobs.find((item) => item.id === jobId);
      if (!job) return;
      const insight = buildAIBrief(job);
      state.aiLog = [
        ...state.aiLog,
        { from: 'user', text: `Request a progress brief for ${job.name}` },
        { from: 'ai', text: insight }
      ];
      persistState();
      render();
      scrollChatToBottom();
    });
  });

  const mapForm = document.getElementById('map-form');
  mapForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(mapForm);
    state.mapAddress = formData.get('address') || state.mapAddress;
    persistState();
    render();
  });

  const aiForm = document.getElementById('ai-form');
  aiForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(aiForm);
    const prompt = (formData.get('prompt') || '').trim();
    if (!prompt) return;
    const aiResponse = generateAIResponse(prompt);
    state.aiLog = [...state.aiLog, { from: 'user', text: prompt }, { from: 'ai', text: aiResponse }];
    aiForm.reset();
    persistState();
    render();
    scrollChatToBottom();
  });

  const chatLog = document.getElementById('chat-log');
  if (chatLog) {
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  const whatsappForm = document.getElementById('whatsapp-form');
  whatsappForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(whatsappForm);
    const number = (formData.get('number') || '').replace(/[^+\d]/g, '');
    const message = formData.get('message') || '';
    const url = `https://wa.me/${encodeURIComponent(number)}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  });
}

function scrollChatToBottom() {
  const chatLog = document.getElementById('chat-log');
  if (chatLog) {
    chatLog.scrollTop = chatLog.scrollHeight;
  }
}

function buildAIBrief(job) {
  const stageSummary = {
    Sale: 'Gathering usage data and ROI scenarios. Next step: finalize utility bill analysis and confirm financing.',
    Design: 'Array layout is underway. Coordinate with design for structural review and AHJ submission.',
    Install: 'Crew scheduled and materials staged. Monitor inspections and punch list tracking.',
    Complete: 'Closeout package ready. Prepare customer success hand-off and testimonial request.'
  };
  return [
    `Opportunity: ${job.name} (${job.type})`,
    `Current stage: ${job.stage}. ${stageSummary[job.stage] || ''}`,
    `Key stats: ${job.kw} kW · ${formatCurrency(job.value)} contract value.`,
    job.contact ? `Primary contact: ${job.contact}. Prep WhatsApp follow-up.` : 'Add a site contact to enable WhatsApp outreach.',
    `Suggested next move: ${suggestNextAction(job)}`
  ]
    .filter(Boolean)
    .join('\n');
}

function suggestNextAction(job) {
  if (job.stage === 'Sale') {
    return 'Send AI-generated financial summary and schedule a virtual walkthrough via WhatsApp.';
  }
  if (job.stage === 'Design') {
    return 'Share Google Maps sketch with design notes and coordinate permitting package.';
  }
  if (job.stage === 'Install') {
    return 'Confirm crew availability, push inspection request, and prep completion checklist.';
  }
  return 'Collect performance data and request referral from customer.';
}

function generateAIResponse(prompt) {
  const focusJobs = getFilteredJobs();
  const metrics = computeMetrics(focusJobs);
  const highlightJob = focusJobs[0];
  const focusLabel = state.segment === 'All' ? 'full' : state.segment.toLowerCase();
  const baseSummary = `Your ${focusLabel} pipeline totals ${formatCurrency(metrics.totalValue)} across ${
    focusJobs.length
  } deals with a ${metrics.probability}% weighted win rate.`;

  if (/follow/i.test(prompt)) {
    return `${baseSummary} Lead with the value drivers of ${highlightJob ? highlightJob.name : 'your top project'}. Reinforce ROI (${(highlightJob?.kw || 0).toFixed(
      1
    )} kW) and offer a WhatsApp walkthrough using the Google Maps layout.`;
  }

  if (/design|array|layout/i.test(prompt)) {
    return `${baseSummary} Use satellite view around ${state.mapAddress} and note roof azimuths. Recommend ${highlightJob ? highlightJob.kw : 15} kW array with 20% oversize buffer for future EV charging.`;
  }

  if (/finance|roi|payback/i.test(prompt)) {
    const projectedSavings = ((highlightJob?.value || 0) * 0.18).toFixed(0);
    return `${baseSummary} Highlight projected savings of ${projectedSavings} over 20 years and bundle storage incentives for upsell.`;
  }

  return `${baseSummary} Suggest next step based on stage: ${highlightJob ? suggestNextAction(highlightJob) : 'Log a new opportunity to kick things off.'}`;
}

render();
