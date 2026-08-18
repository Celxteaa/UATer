/* UATer — IndexedDB data layer.
   All app data (projects + test cases) lives in IndexedDB, so the app is fully
   functional offline: create/read/update/delete, import and export all work
   without any network connection once the app shell has loaded once.
*/

const DB_NAME = "uat_bench_db";
const DB_VERSION = 1;
const STORE_PROJECTS = "projects";
const STORE_CASES = "testcases";

let _dbPromise = null;

function openDB() {
  if (_dbPromise) return _dbPromise;
  _dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_CASES)) {
        const store = db.createObjectStore(STORE_CASES, { keyPath: "id" });
        store.createIndex("projectId", "projectId", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return _dbPromise;
}

function tx(storeName, mode) {
  return openDB().then((db) => db.transaction(storeName, mode).objectStore(storeName));
}

function uid(prefix) {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix ? prefix + "_" : ""}${Date.now().toString(36)}${rand}`;
}

const DB = {
  uid,

  // ---------------- Projects ----------------
  async listProjects() {
    const store = await tx(STORE_PROJECTS, "readonly");
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result.sort((a, b) => a.createdAt - b.createdAt));
      req.onerror = () => reject(req.error);
    });
  },
  async createProject(name, description) {
    const store = await tx(STORE_PROJECTS, "readwrite");
    const project = {
      id: uid("proj"),
      name: name.trim(),
      description: (description || "").trim(),
      createdAt: Date.now(),
    };
    return new Promise((resolve, reject) => {
      const req = store.add(project);
      req.onsuccess = () => resolve(project);
      req.onerror = () => reject(req.error);
    });
  },
  async deleteProject(id) {
    const store = await tx(STORE_PROJECTS, "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },

  // ---------------- Test cases ----------------
  async listCasesByProject(projectId) {
    const store = await tx(STORE_CASES, "readonly");
    return new Promise((resolve, reject) => {
      const idx = store.index("projectId");
      const req = idx.getAll(IDBKeyRange.only(projectId));
      req.onsuccess = () => resolve(req.result.sort((a, b) => (a.seq || 0) - (b.seq || 0)));
      req.onerror = () => reject(req.error);
    });
  },
  async deleteCasesByProject(projectId) {
    const cases = await this.listCasesByProject(projectId);
    const store = await tx(STORE_CASES, "readwrite");
    return Promise.all(
      cases.map(
        (c) =>
          new Promise((resolve, reject) => {
            const req = store.delete(c.id);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
          })
      )
    );
  },
  async nextSeq(projectId) {
    const cases = await this.listCasesByProject(projectId);
    return cases.reduce((max, c) => Math.max(max, c.seq || 0), 0) + 1;
  },
  async saveCase(caseObj) {
    const store = await tx(STORE_CASES, "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put(caseObj);
      req.onsuccess = () => resolve(caseObj);
      req.onerror = () => reject(req.error);
    });
  },
  async bulkSaveCases(caseArr) {
    const store = await tx(STORE_CASES, "readwrite");
    return Promise.all(
      caseArr.map(
        (c) =>
          new Promise((resolve, reject) => {
            const req = store.put(c);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
          })
      )
    );
  },
  async deleteCase(id) {
    const store = await tx(STORE_CASES, "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },
};

window.DB = DB;
