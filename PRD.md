# תוכנית: "תפוס את החפרפרת" – משחק Firebase

## Context
מטלת כיתה: לבנות משחק פשוט עם Claude Code, עם GitHub ו-Firebase (Anonymous Auth, Firestore, Hosting), לוח מובילים משותף ופרסום. זמן ההגשה: כשעה. התיקייה ריקה. כבר מותקנים node, git ו-gh (gh עדיין לא מחובר). Firebase CLI מותקן עכשיו ברקע.

## צ'קליסט דרישות המטלה (אסור לפספס)
- [ ] עבודה ב-Plan Mode ותוכנית מאושרת, נשמרת כ-**PRD.md**
- [ ] מסך פתיחה עם הוראות
- [ ] כניסה עם כינוי והתחברות **אנונימית** ב-Firebase Auth
- [ ] משחק וניקוד
- [ ] שמירת תוצאות ב-**Cloud Firestore** ולוח מובילים **משותף**
- [ ] מותאם למחשב ולנייד (רספונסיבי, מגע)
- [ ] **Security Rules** בסיסיים, ואין מידע אישי מעבר לכינוי
- [ ] כמה commits לאורך הדרך, לא commit אחד בסוף
- [ ] פרסום ב-**Firebase Hosting** עם קישור פעיל
- [ ] ריפו **פרטי** ב-GitHub עם הרשאת צפייה למרצה (הוספה כ-collaborator)
- [ ] קבצים: `README.md`, `PRD.md`, `CLAUDE.md`, `public/`, `firebase.json`, `firestore.rules`
- [ ] (המשתמש) פוסט ב-Padlet ומשוב ל-2 משחקים של עמיתים

## המשחק
- לוח 3×3 עם 9 חורים, 30 שניות.
- חפרפרת 🐹 קופצת בחור אקראי. פגיעה בה מוסיפה +1.
- הקושי עולה עם הזמן: זמן ההופעה יורד מ-~900ms ל-~450ms.
- חפרפרת זהב ⭐ (בסיכוי ~10%) שווה +3.
- `pointerdown` במקום click, כדי שהתגובה בנייד תהיה מהירה.

## מסכים (SPA אחד, עברית RTL)
1. **פתיחה:** כותרת, הוראות, שדה כינוי (1–20 תווים) וכפתור "התחל". הלחיצה מבצעת `signInAnonymously`.
2. **משחק:** טיימר, ניקוד ולוח.
3. **סיום:** הניקוד, שמירה ל-Firestore, טבלת 10 המובילים (השורה שלי מודגשת), "שחק שוב".

## מבנה קבצים
- `public/index.html`, `public/style.css`, `public/app.js`: Firebase JS SDK v10 מודולרי מ-CDN של gstatic, בלי build.
- `public/firebase-config.js`: ה-config של אפליקציית ה-Web. מפתח ה-API של Firebase ציבורי מטבעו, וההגנה היא ה-Rules.
- `firebase.json`: hosting מ-`public` והפניה ל-`firestore.rules`.
- `.firebaserc`: מזהה הפרויקט.
- `firestore.rules`, `README.md`, `PRD.md`, `CLAUDE.md`, `.gitignore`.

## מודל נתונים וכללי אבטחה
אוסף `scores`, מסמך עם מזהה אוטומטי: `{uid, nickname, score, createdAt}`.
```
match /scores/{id} {
  allow read: if true;
  allow create: if request.auth != null
    && request.resource.data.keys().hasOnly(['uid','nickname','score','createdAt'])
    && request.resource.data.uid == request.auth.uid
    && request.resource.data.nickname is string
    && request.resource.data.nickname.size() >= 1 && request.resource.data.nickname.size() <= 20
    && request.resource.data.score is int
    && request.resource.data.score >= 0 && request.resource.data.score <= 200
    && request.resource.data.createdAt == request.time;
  allow update, delete: if false;
}
// כל השאר חסום
```
שאילתת הלוח: `orderBy('score','desc'), limit(10)`. היא לא דורשת אינדקס מורכב.

## חלוקת עבודה
**המשתמש (במקביל, עכשיו):**
1. ב-Firebase Console: ליצור פרויקט (בלי Analytics), להפעיל Authentication → Anonymous, ליצור Firestore Database (production mode, אזור `eur3`), ולרשום אפליקציית Web ולהעתיק את ה-`firebaseConfig`.
2. בטרמינל: `gh auth login` ו-`firebase login`. שתיהן התחברויות שהמשתמש עושה בעצמו.
3. לשלוח: את ה-config, את ה-Project ID ואת שם המשתמש של המרצה ב-GitHub.

**Claude:**
1. `git init`, ואז PRD.md (התוכנית הזו), CLAUDE.md ו-README → commit.
2. הקוד של המשחק → commit.
3. `firestore.rules`, `firebase.json` ו-`.firebaserc` → commit.
4. `gh repo create <name> --private --source . --push`, ואחר כך `gh api` להוספת המרצה כ-collaborator (read).
5. `firebase deploy --only hosting,firestore:rules`.
6. עדכון README עם הקישור החי → commit ו-push.

## בדיקה
- לפני deploy: הרצה מקומית עם `npx serve public` או `firebase serve`, ובדיקה בדפדפן המובנה במחשב ובתצוגת mobile (375px).
- אחרי deploy: לפתוח את ה-URL של hosting, לשחק משחק אחד, ולוודא שהתוצאה מופיעה בלוח ובקונסולת Firestore.
- בדיקת rules: מהקונסולה של הדפדפן לנסות לכתוב score=9999. אמור להיכשל עם permission-denied.
