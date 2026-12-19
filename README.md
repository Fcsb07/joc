# NEON RUNNER // Echo Protocol

Versiune extinsă a jocului endless-runner sci-fi, rescrisă cu Three.js și WebGL. Proiectul nu are dependențe npm: Three.js este încărcat din CDN, iar logica de joc și testele rulează local cu Node.js.

## Ce include versiunea nouă

- mediu procedural cu segmente de coridor, grid neon, arce, țevi, ecrane, stele și planetă;
- personaj articulat cu animație de alergare, săritură, alunecare și efecte de propulsie;
- 4 personaje selectabile din meniu (Runner, Robot, Pisică, Crocodil), fiecare cu rig propriu, coadă animată la pisică/crocodil și alegere salvată local;
- iluminare PBR, umbre, fog, bloom și camera cu efecte de viteză;
- crystal combo, multiplicator de scor și energie colectabilă;
- Phase Dash cu consum de energie și cooldown;
- Overdrive la energie maximă, cu viteză și câmp vizual crescut;
- power-up-uri pentru scut, magnet și overdrive;
- obstacole variate: bariere, hurdle-uri, porți de alunecare, drone mobile și lasere ciclice;
- secțiuni noi la fiecare 750 m, cu palete vizuale diferite;
- meniu, pauză, game over, record local și controale touch/tastatură.

## Rulează local

Din directorul repository-ului:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Deschide `http://127.0.0.1:8000` într-un browser modern. Serverul este legat doar la loopback; Three.js trebuie încărcat de pe CDN la prima deschidere.

## Controale

| Acțiune | Tastatură | Touch |
|---------|-----------|-------|
| Schimbă banda | ← → / A D | swipe stânga/dreapta sau butoanele direcționale |
| Sari | ↑ / W / Space | swipe sus sau butonul sus |
| Alunecă / coboară rapid | ↓ / S | swipe jos sau butonul jos |
| Phase Dash | Shift / E | butonul Phase Dash |
| Overdrive | Q | butonul Overdrive |
| Pauză | P / Escape | butonul Pauză |
| Sunet | M | butonul Sunet |

## Verificări locale

```bash
npm run check
npm test
```

`npm run check` verifică sintaxa modulelor JavaScript. `npm test` rulează testele logice pentru benzi, fizică, energie, combo, coliziuni și dificultate.
