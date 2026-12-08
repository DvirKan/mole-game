# CLAUDE.md – הנחיות קבועות לסוכן

## הפרויקט
"תפוס את החפרפרת": משחק דפדפן של 30 שניות עם לוח מובילים משותף. התכנון נמצא ב-`PRD.md`.

## סטאק
- HTML, CSS ו-JavaScript וניל ב-`public/`, בלי build ובלי bundler.
- Firebase JS SDK v10 מודולרי, נטען מה-CDN של gstatic.
- Firebase: Anonymous Auth, Cloud Firestore (אוסף `scores`), Hosting.

## כללים
- ממשק בעברית, RTL. חייב לעבוד במחשב ובנייד (מגע, רוחב 360px ומעלה).
- לא אוספים מידע אישי מלבד כינוי (עד 20 תווים).
- כל שינוי במבנה המסמך ב-`scores` מחייב לעדכן גם את `firestore.rules`.
- אסור לפתוח קריאה או כתיבה גורפת ב-rules. מותר רק create מאומת עם ולידציה. update ו-delete חסומים.
- commit קטן וברור אחרי כל שלב.

## פקודות
- הרצה מקומית: `npx serve public`
- פריסה: `firebase deploy --only hosting,firestore:rules`
