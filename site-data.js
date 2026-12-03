(function () {
  const KEY = 'esut_department_data';
  const SESSION_KEY = 'esutAdminSession';
  const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const fallbackStaff = [
    { id:'staff-hod-1', name:'Dr. Prof. Agu Solomon Amaechi', role:'Head of Department', photo:'staff/HOD- DR.PROF AGU SOLOMON AMAECHI.jpg' },
    { id:'staff-prof-1', name:'Prof. E. C. Onyeneje', role:'Professor', photo:'staff/PROF. E. C. ONYENEJE.png' },
    { id:'staff-prof-2', name:'Prof. Ike Onyishi', role:'Professor', photo:'staff/PROF. IKE ONYISHI.jpg' },
    { id:'staff-prof-3', name:'Prof. Mrs. Obiageli Omeje', role:'Professor', photo:'staff/Prof. Mrs. OBIAGELI OMEJE.png' },
    { id:'staff-prof-4', name:'Prof. Regina Eya', role:'Professor', photo:'staff/PROF. REGINA EYA.png' },
    { id:'staff-assoc-1', name:'Assoc. Prof. Elvis Anthony Benjamin', role:'Associate Professor', photo:'staff/ASSOC. PROF ELVIS ANTHONY BENJAMIN.png' },
    { id:'staff-assoc-2', name:'Assoc. Prof. Tobias Obidra Odor', role:'Associate Professor', photo:'staff/ASSOC. PROF TOBIAS OBIDRA ODOR.png' },
    { id:'staff-dr-1', name:'Dr. Adaobi Chika Eze', role:'Senior Lecturer', photo:'staff/DR. ADAOBI CHIKA EZE.png' },
    { id:'staff-dr-2', name:'Dr. Anthonia Chiozie Nwatu', role:'Senior Lecturer', photo:'staff/DR. ANTHONIA CHIOZIE NWATU.png' },
    { id:'staff-dr-3', name:'Dr. Benedict Chidi Ugwuanyi', role:'Senior Lecturer', photo:'staff/DR. BENEDICT CHIDI UGWUANYI.png' },
    { id:'staff-dr-4', name:'Dr. Bernard Keneschukwu Anikene', role:'Senior Lecturer', photo:'staff/DR. BERNARD KENESCHUKWU ANIKENE.png' },
    { id:'staff-dr-5', name:'Dr. Chimezie Chikwendu', role:'Senior Lecturer', photo:'staff/DR. CHIMEZIE CHIKWENDU.png' },
    { id:'staff-dr-6', name:'Dr. Hycianth Ejike Mgbenkemdi', role:'Senior Lecturer', photo:'staff/DR. HYCIANTH EJIKE MGBENKEMDI.png' },
    { id:'staff-dr-7', name:'Dr. Raphael Ugwu Anike', role:'Senior Lecturer', photo:'staff/DR. RAPHAEL UGWU ANIKE.png' },
    { id:'staff-dr-8', name:'Dr. Uche James Abor', role:'Senior Lecturer', photo:'staff/DR. UCHE JAMES ABOR.png' },
    { id:'staff-other-1', name:'Jacinta Nwakego Nwachukwu', role:'Staff Member', photo:'staff/JACINTA NWAKEGO NWACHUKWU.png' },
    { id:'staff-other-2', name:'Jude Chukwudi Ekwo', role:'Staff Member', photo:'staff/JUDE CHUKWUDI EKWO.png' },
    { id:'staff-other-3', name:'Louisa Ifeoma Anikwe', role:'Staff Member', photo:'staff/LOUISA IFEOMA ANIKWE.png' },
    { id:'staff-other-4', name:'Michael Arinze Eze', role:'Staff Member', photo:'staff/MICHAEL ARINZE EZE.png' },
    { id:'staff-other-5', name:'Pamela Adaobi Ogbozor', role:'Staff Member', photo:'staff/PAMELA ADAOBI OGBOZOR.png' }
  ];
  const fallback = { news:[], events:[], courses:[], staff:fallbackStaff, gallery:[] };

  function normalize(data) {
    const result = data && typeof data === 'object' ? data : {};
    for (const name of ['news','events','courses','staff','gallery']) if (!Array.isArray(result[name])) result[name] = [];
    if (result.staff.length === 0) result.staff = JSON.parse(JSON.stringify(fallbackStaff));
    return result;
  }
  function sessionToken() {
    try { const session=JSON.parse(localStorage.getItem(SESSION_KEY)||'null'); return session&&session.token&&session.expiresAt>Date.now()?session.token:''; }
    catch(error) { return ''; }
  }
  async function load() {
    try {
      const response = await fetch('/api/data', { cache:'no-store' });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || `Content service returned ${response.status}`);
      const data = normalize(result.data);
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch(error) {}
      return data;
    } catch(error) {
      if (!isLocal) return normalize(fallback);
      try { return normalize(JSON.parse(localStorage.getItem(KEY)||'null')); } catch(parseError) { return normalize(fallback); }
    }
  }
  async function save(data) {
    const token=sessionToken();
    if(!token) throw new Error('Sign in again before publishing changes.');
    const response=await fetch('/api/save-data',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${token}`},body:JSON.stringify({data:normalize(data)})});
    const result=await response.json().catch(()=>({}));
    if(!response.ok||!result.success) throw new Error(result.error||`Save failed (${response.status}).`);
    try{localStorage.setItem(KEY,JSON.stringify(data));}catch(error){}
    window.dispatchEvent(new CustomEvent('esutDataChanged',{detail:data}));
    return true;
  }
  async function mutate(collection,operation){const data=await load();if(!Object.prototype.hasOwnProperty.call(fallback,collection))throw new Error('Unknown content collection.');const result=operation(data[collection]);await save(data);return result;}
  function createId(prefix){return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2,8)}`;}
  window.ESUTData={KEY,load,save,createId,isUsingAPI:()=>!isLocal,add:(collection,item)=>mutate(collection,items=>{const created={...item,id:item.id||createId(collection.slice(0,-1))};items.push(created);return created;}),update:(collection,item)=>mutate(collection,items=>{const index=items.findIndex(entry=>entry.id===item.id);if(index<0)throw new Error('Item not found. Refresh and retry.');items[index]={...items[index],...item};return items[index];}),delete:(collection,id)=>mutate(collection,items=>{const index=items.findIndex(entry=>entry.id===id);if(index>=0)items.splice(index,1);return true;})};
})();
