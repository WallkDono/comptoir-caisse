/* Comptoir : couche de données sur Supabase.
   Même forme que le magasin local de l'app : doc("col/id") et collection("col"),
   avec get/set/update/delete/onSnapshot. Tout vit dans la table public.docs. */
(function () {
  function split(path) {
    const i = path.indexOf('/');
    if (i < 1 || path.indexOf('/', i + 1) !== -1) throw new TypeError('Chemin invalide : ' + path);
    return [path.slice(0, i), path.slice(i + 1)];
  }
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const err = (e) => { const x = new Error(e && e.message || 'erreur'); x.code = e && e.code === '42501' ? 'invalid_argument' : (e && e.code) || 'unavailable'; return x; };

  window.createSupabaseStore = function (sb) {
    const cache = {};            // col -> Map(id -> data)
    const subs = new Set();      // {col, id?, order?, limit?, fn}
    let channel = null;
    const snapDoc = (id, data) => ({ id, exists: data !== undefined, data: () => data, metadata: { fromCache: false, hasPendingWrites: false } });
    function colSnap(s) {
      const m = cache[s.col] || new Map();
      let docs = [...m.entries()].map(([id, d]) => snapDoc(id, d));
      if (s.order) {
        const [f, dir] = s.order;
        docs.sort((a, b) => { const x = a.data()[f], y = b.data()[f]; return (x > y ? 1 : x < y ? -1 : 0) * (dir === 'desc' ? -1 : 1); });
      } else docs.sort((a, b) => (a.id > b.id ? 1 : -1));
      if (s.limit) docs = docs.slice(0, s.limit);
      return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false }, docChanges: () => [] };
    }
    function emit(col) {
      subs.forEach((s) => {
        if (s.col !== col) return;
        if (s.id) s.fn(snapDoc(s.id, (cache[col] || new Map()).get(s.id)));
        else s.fn(colSnap(s));
      });
    }
    function local(col, id, data) {
      const m = cache[col] || (cache[col] = new Map());
      if (data === undefined) m.delete(id); else m.set(id, data);
      emit(col);
    }
    function ensureChannel() {
      if (channel) return;
      channel = sb.channel('comptoir-docs')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, (p) => {
          const row = p.eventType === 'DELETE' ? p.old : p.new;
          if (!row || !row.col) return;
          if (!cache[row.col]) return;            // collection non suivie ici
          local(row.col, row.id, p.eventType === 'DELETE' ? undefined : row.data);
        })
        .subscribe();
    }
    const loaded = {};
    async function load(s) {
      let q = sb.from('docs').select('id,data').eq('col', s.col);
      if (s.id) q = q.eq('id', s.id);
      if (s.order) q = q.order('data->' + s.order[0], { ascending: s.order[1] !== 'desc' });
      q = q.limit(s.limit || 5000);
      const { data, error } = await q;
      if (error) throw err(error);
      const m = cache[s.col] || (cache[s.col] = new Map());
      if (!s.id && !s.limit) m.clear();
      data.forEach((r) => m.set(r.id, r.data));
      if (s.id && !data.length) m.delete(s.id);
    }
    function subscribe(s, fn, onErr) {
      s.fn = fn; subs.add(s); ensureChannel();
      cache[s.col] = cache[s.col] || new Map();
      load(s).then(() => { loaded[s.col] = true; s.id ? fn(snapDoc(s.id, cache[s.col].get(s.id))) : fn(colSnap(s)); })
        .catch((e) => onErr && onErr(e));
      return () => subs.delete(s);
    }
    function docRef(path) {
      const [col, id] = split(path);
      return {
        id, path,
        async get() {
          const { data, error } = await sb.from('docs').select('data').eq('col', col).eq('id', id).maybeSingle();
          if (error) throw err(error);
          return snapDoc(id, data ? data.data : undefined);
        },
        async set(d) {
          const body = JSON.parse(JSON.stringify(d));
          const { error } = await sb.from('docs').upsert({ col, id, data: body, updated_at: new Date().toISOString() });
          if (error) throw err(error);
          if (cache[col]) local(col, id, body);
        },
        async update(patch) {
          const body = JSON.parse(JSON.stringify(patch));
          const { error } = await sb.rpc('doc_merge', { p_col: col, p_id: id, patch: body });
          if (error) throw err(error);
          if (cache[col] && cache[col].has(id)) local(col, id, { ...cache[col].get(id), ...body });
        },
        async delete() {
          const { error } = await sb.from('docs').delete().eq('col', col).eq('id', id);
          if (error) throw err(error);
          if (cache[col]) local(col, id, undefined);
        },
        onSnapshot(fn, onErr) { return subscribe({ col, id }, fn, onErr); },
      };
    }
    function query(col, order, limit) {
      return {
        path: col,
        doc: (id) => docRef(col + '/' + (id || rid())),
        orderBy: (f, dir) => query(col, [f, dir || 'asc'], limit),
        limit: (n) => query(col, order, n),
        async get() { const s = { col, order, limit }; await load(s); return colSnap(s); },
        onSnapshot(fn, onErr) { return subscribe({ col, order, limit }, fn, onErr); },
      };
    }
    return {
      doc: docRef,
      collection: (c) => query(c),
      async claim(jobId, device) {
        const { data, error } = await sb.rpc('claim_print_job', { job_id: jobId, device });
        if (error) throw err(error);
        return !!data;
      },
    };
  };
})();
