# NEON RUNNER 2077

Joc endless-runner sci-fi futurist, reconstructie completa a conceptului "Temple Runner" cu grafica 3D avansata (Three.js + WebGL).

## Functionalitati

- **Grafica 3D** cu bloom post-processing, fog volumetric, starfield, pereti cu neon si arce luminoase
- **Personaj holografic** cu animatie de alergare, jet de propulsie si inel de glow la sol
- **Mecanici**: 3 benzi, saritura, alunecare, monede (cristale de energie)
- **Obstacle variate**: bariere de energie, bariere joase (de sarit), obstacole deasupra (de alunecat), drone inamici care se misca
- **Dificultate progresiva**: viteza creste pe masura ce avansezi
- **Efecte**: particule la colectare, screen shake la impact, FOV kick la viteza mare
- **Audio**: sunete generate procedural cu Web Audio API
- **Controls**: swipe (touch) + tastatura (sageti / WASD)

## Ruleaza

Deschide `index.html` intr-un browser modern (Chrome, Firefox, Edge, Safari). Three.js se incarca din CDN.

Sau serveste directorul local:

```bash
python3 -m http.server 8000
# apoi deschide http://localhost:8000
```

## Control

| Actiune | Touch | Tastatura |
|---------|-------|-----------|
| Schimba banda | Swipe stanga/dreapta | ← → / A D |
| Saritura | Swipe sus | ↑ / W / Space |
| Alunecare | Swipe jos | ↓ / S |
