# Fizio Perform by Vlad Iosif · Landing page

Pagină de prezentare pentru cabinetul de kinetoterapie **Fizio Perform by Vlad Iosif** (București).
Conținutul provine de pe site-ul vechi (vladfizio-ro7.webnode.ro), cu greșelile de scriere corectate.

## Structură

| Fișier | Rol |
|---|---|
| `index.html` | Pagina (tot conținutul) |
| `styles.css` | Stiluri, layout responsive, animații |
| `main.js` | Meniu, tab-uri, videoclipuri, articole, formular, animații la scroll |
| `assets/img/` | Fotografiile site-ului, siglele și thumbnail-urile YouTube |
| `serve.py` | Server local de test (afișează corect imaginile .webp) |
| `PRODUCT.md`, `DESIGN.md` | Note despre produs și sistemul vizual |

Fără build și fără dependențe: e HTML/CSS/JS simplu.

## Rulare locală

```bash
python serve.py
```

Apoi deschide http://localhost:5510.

## Publicare

Orice găzduire statică merge (GitHub Pages, Netlify, Cloudflare Pages): se urcă fișierele așa cum sunt.
Pentru GitHub Pages: *Settings → Pages → Deploy from a branch → `main` / root*.

## De completat

- Fotografii reale pentru cele 5 carduri de servicii (acum folosesc `assets/img/placeholder.png`).
- Descriere proprie pentru „Kinetoterapie Profesională” (pe site-ul vechi e identică cu cea de la Evaluare).
- După alegerea domeniului: adresă completă pentru imaginea `og:image` și, ideal, fonturile găzduite local (GDPR).
