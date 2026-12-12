// DAY BY DAY · Firebase 어댑터 (Google 로그인 + Firestore 실시간 동기화)
// 번들: esbuild src/fire.js --bundle --minify --format=iife --outfile=../dbd/js/fire.js
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, getDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

// 웹 앱 설정값은 공개돼도 되는 값입니다. 접근은 Firestore 보안 규칙(본인 uid 만)으로 막습니다.
const config = {
  apiKey: 'AIzaSyAKcM8gzH5pF3MGNKG_bojKvt-iImcMUW8',
  authDomain: 'daybyday-d75fa.firebaseapp.com',
  projectId: 'daybyday-d75fa',
  storageBucket: 'daybyday-d75fa.firebasestorage.app',
  messagingSenderId: '716452504658',
  appId: '1:716452504658:web:2e1d99aab4481235052b8b'
};

const app = initializeApp(config);
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
const db = getFirestore(app);

window.DBDFire = {
  onUser(cb) { return onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, name: u.displayName || '', email: u.email || '' } : null)); },
  signIn() { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return signInWithPopup(auth, p); },
  signOut() { return signOut(auth); },
  // Store 가 쓰는 공통 어댑터: users/<uid>/docs/<core | m-YYYY-MM>
  adapter(uid) {
    const col = collection(db, 'users', uid, 'docs');
    return {
      kind: 'firebase', uid,
      // 첫 스냅숏 = 전체 문서, 이후 = 다른 기기에서 바뀐 문서만
      watch(onDocs, onErr) {
        return onSnapshot(col, snap => {
          const changed = {};
          snap.docChanges().forEach(c => { if (c.type !== 'removed' && !c.doc.metadata.hasPendingWrites) changed[c.doc.id] = c.doc.data(); });
          onDocs(changed, snap.metadata.fromCache);
        }, onErr);
      },
      set(k, v) { return setDoc(doc(col, k), v); }
    };
  },
  // 업무 버전 작업물(캡처 미리보기 · AI 정리): users/<uid>/workfiles/<id>. docs 와 따로 둬서 실시간 동기화에 끌려오지 않게
  files(uid) {
    const col = collection(db, 'users', uid, 'workfiles');
    return {
      get(id) { return getDoc(doc(col, id)).then(s => s.exists() ? s.data() : null); },
      set(id, v) { return setDoc(doc(col, id), v); },
      del(id) { return deleteDoc(doc(col, id)); }
    };
  }
};
window.dispatchEvent(new Event('dbdfire'));
