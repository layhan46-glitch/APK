// app.js
const cards = [
  { title:'Pick Date', key:'pick_date' },
  { title:'Create Match', key:'create_match' },
  { title:'Bet', key:'bet' },
  { title:'Goal Score', key:'goal_score' },
  { title:'Match List', key:'match_list' },
  { title:'Team', key:'team' },
  { title:'Customer', key:'customer' },
  { title:'Daily Report', key:'daily_report' },
  { title:'All Report', key:'all_report' },
  { title:'Delete', key:'delete' },
];

const icons = {
  pick_date: '📅',
  create_match: '⚽',
  bet: '💵',
  goal_score: '🎯',
  match_list: '📋',
  team: '👥',
  customer:'🧑‍🤝‍🧑',
  daily_report:'📄',
  all_report:'📊',
  delete:'🗑️'
};

function formatDate(d=new Date()){
  return d.toLocaleDateString();
}

function init(){
  document.getElementById('top-date').textContent = 'Date: ' + formatDate();
  renderHome();
}

function renderHome(){
  const grid = document.getElementById('home-grid');
  grid.innerHTML = '';
  const tmpl = document.getElementById('card-template');
  cards.forEach(c => {
    const node = tmpl.content.cloneNode(true);
    const card = node.querySelector('.card');
    node.querySelector('.card-icon').textContent = icons[c.key] || '❔';
    node.querySelector('.card-title').textContent = c.title;
    card.addEventListener('click', () => openPage(c.key, c.title));
    grid.appendChild(node);
  });
}

function openPage(key, title){
  const container = document.getElementById('page-container');
  container.classList.remove('hidden');
  const html = pageContent(key, title);
  container.innerHTML = <div class="page"><div style="display:flex;justify-content:space-between;align-items:center">
    <h2>${title}</h2>
    <button class="btn" id="close-page">Close</button>
  </div><div id="page-body" style="margin-top:12px">${html}</div></div>;
  document.getElementById('close-page').addEventListener('click', closePage);
  attachPageListeners(key);
}

function closePage(){ document.getElementById('page-container').classList.add('hidden'); }

function pageContent(key, title){
  switch(key){
    case 'create_match':
      return <div>
        <div class="form-row"><input id="match-title" placeholder="Match title (e.g. Team A vs Team B)"/></div>
        <div class="form-row"><input id="match-date" type="date"/></div>
        <div class="form-row"><button id="save-match" class="btn">Save Match</button></div>
        <hr/>
        <div id="matches-list" class="list"></div>
      </div>;
    case 'match_list':
      return <div><div id="matches-list-main"></div></div>;
    case 'bet':
      return <div>
        <div class="form-row">
          <select id="bet-match-select"></select>
          <input id="bet-amount" placeholder="Amount" type="number" />
        </div>
        <div class="form-row"><button id="save-bet" class="btn">Place Bet</button></div>
        <hr/>
        <div id="bets-list"></div>
      </div>;
    case 'customer':
      return <div>
        <div class="form-row"><input id="customer-name" placeholder="Customer name"/></div>
        <div class="form-row"><input id="customer-phone" placeholder="Phone"/></div>
        <div class="form-row"><button id="save-customer" class="btn">Add Customer</button></div>
        <hr/>
        <div id="customers-list"></div>
      </div>;
    case 'daily_report':
    case 'all_report':
      return <div><button id="export-csv" class="btn">Export CSV</button><div id="report-body" style="margin-top:12px"></div></div>;
    case 'delete':
      return <div>
        <p class="small">Delete all local data (matches, bets, customers)</p>
        <div class="form-row"><button id="delete-all" class="btn">Delete All Data</button></div>
      </div>;
    default:
      return <div><p class="small">Page for ${title} (implement details)</p></div>;
  }
}

function attachPageListeners(key){if (key === 'create_match'){
    document.getElementById('save-match').addEventListener('click', async ()=>{
      const title = document.getElementById('match-title').value.trim();
      const date = document.getElementById('match-date').value;
      if (!title || !date) return alert('Please fill title and date');
      await Db.add('matches', { title, date });
      loadMatchesList();
      document.getElementById('match-title').value='';
      document.getElementById('match-date').value='';
    });
    loadMatchesList();
  }

  if (key === 'match_list'){
    loadMatchesList('matches-list-main');
  }

  if (key === 'bet'){
    populateMatchSelect();
    document.getElementById('save-bet').addEventListener('click', async ()=>{
      const matchId = Number(document.getElementById('bet-match-select').value);
      const amount = Number(document.getElementById('bet-amount').value);
      if (!matchId || !amount) return alert('pick match and amount');
      await Db.add('bets', { match_id: matchId, amount, created_at: new Date().toISOString() });
      document.getElementById('bet-amount').value='';
      loadBetsList();
    });
    loadBetsList();
  }

  if (key === 'customer'){
    document.getElementById('save-customer').addEventListener('click', async ()=>{
      const name = document.getElementById('customer-name').value.trim();
      const phone = document.getElementById('customer-phone').value.trim();
      if (!name) return alert('Enter name');
      await Db.add('customers', { name, phone, created_at: new Date().toISOString() });
      document.getElementById('customer-name').value='';
      document.getElementById('customer-phone').value='';
      loadCustomersList();
    });
    loadCustomersList();
  }

  if (key === 'daily_report' || key === 'all_report'){
    document.getElementById('export-csv').addEventListener('click', generateCSVReport);
    generateReport();
  }

  if (key === 'delete'){
    document.getElementById('delete-all').addEventListener('click', async ()=>{
      if (!confirm('Delete ALL local data?')) return;
      // delete by reading all and deleting individually
      const matches = await Db.getAll('matches');
      for (const m of matches) await Db.del('matches', m.id);
      const bets = await Db.getAll('bets');
      for (const b of bets) await Db.del('bets', b.id);
      const customers = await Db.getAll('customers');
      for (const c of customers) await Db.del('customers', c.id);
      alert('All data removed.');
    });
  }
}

/* helper loaders */
async function loadMatchesList(targetId='matches-list'){
  const dom = document.getElementById(targetId);
  const list = await Db.getAll('matches');
  if (!dom) return;
  if (list.length === 0) dom.innerHTML = '<p class="small">No matches yet.</p>';
  else {
    dom.innerHTML = list.map(m => <div class="list-item"><div>
      <div><strong>${m.title}</strong></div>
      <div class="small">${m.date}</div>
    </div><div><button data-id="${m.id}" class="btn small-btn">Delete</button></div></div>).join('');
    dom.querySelectorAll('.small-btn').forEach(btn=>{
      btn.addEventListener('click', async e=>{
        const id = Number(btn.getAttribute('data-id'));
        await Db.del('matches', id);
        loadMatchesList(targetId);
      });
    });
  }
}

async function populateMatchSelect(){
  const sel = document.getElementById('bet-match-select');
  sel.innerHTML = '';
  const matches = await Db.getAll('matches');
  if (matches.length === 0) sel.innerHTML = '<option value="">-- No matches --</option>';
  else {
    sel.innerHTML = matches.map(m => <option value="${m.id}">${m.title} (${m.date})</option>).join('');
  }
}

async function loadBetsList(){
  const dom = document.getElementById('bets-list');
  const bets = await Db.getAll('bets');const matches = await Db.getAll('matches');
  if (!dom) return;
  if (bets.length === 0) dom.innerHTML = '<p class="small">No bets placed.</p>';
  else {
    dom.innerHTML = bets.map(b => {
      const m = matches.find(mm => mm.id === b.match_id) || {title:'Unknown'};
      return <div class="list-item"><div>
        <div><strong>${m.title}</strong></div>
        <div class="small">${b.amount} - ${new Date(b.created_at).toLocaleString()}</div>
      </div><div><button data-id="${b.id}" class="btn small-btn">Del</button></div></div>;
    }).join('');
    dom.querySelectorAll('.small-btn').forEach(btn=>{
      btn.addEventListener('click', async ()=>{
        const id = Number(btn.getAttribute('data-id'));
        await Db.del('bets', id);
        loadBetsList();
      });
    });
  }
}

async function loadCustomersList(){
  const dom = document.getElementById('customers-list');
  const cs = await Db.getAll('customers');
  if (!dom) return;
  if (cs.length === 0) dom.innerHTML = '<p class="small">No customers.</p>';
  else dom.innerHTML = cs.map(c => <div class="list-item"><div>
    <div><strong>${c.name}</strong></div>
    <div class="small">${c.phone || ''}</div>
  </div><div><button data-id="${c.id}" class="btn small-btn">Del</button></div></div>).join('');
  dom.querySelectorAll('.small-btn').forEach(btn=>{
    btn.addEventListener('click', async ()=>{
      const id = Number(btn.getAttribute('data-id'));
      await Db.del('customers', id);
      loadCustomersList();
    });
  });
}

async function generateReport(){
  const repDom = document.getElementById('report-body');
  const matches = await Db.getAll('matches');
  const bets = await Db.getAll('bets');
  const customers = await Db.getAll('customers');

  repDom.innerHTML = 
    <div class="small"><strong>Matches:</strong> ${matches.length}</div>
    <div class="small"><strong>Bets:</strong> ${bets.length}</div>
    <div class="small"><strong>Customers:</strong> ${customers.length}</div>
  ;
}

async function generateCSVReport(){
  const matches = await Db.getAll('matches');
  const bets = await Db.getAll('bets');
  const customers = await Db.getAll('customers');

  let csv = 'type,id,ref,title,date,amount,name,phone,created_at\n';
  matches.forEach(m => {
    csv += match,${m.id},,${escapeCsv(m.title)},${m.date},,,,\n;
  });
  bets.forEach(b => {
    csv += bet,${b.id},${b.match_id},,,${b.amount},,,${b.created_at}\n;
  });
  customers.forEach(c => {
    csv += customer,${c.id},, , , ,${escapeCsv(c.name)},${c.phone},${c.created_at}\n;
  });

  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'fbpos_report.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
function escapeCsv(s='') {
  s = String(s).replace(/"/g, '""');
  if (s.includes(',') || s.includes('\n')) return "${s}";
  return s;
}

window.addEventListener('load', ()=>{ Db.openDb().then(init); });