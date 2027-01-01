# Shelfmade site

The website for Shelfmade, a two-person studio that makes paid guides with small creators.

- The row of books at the top is live 3D, made with three.js. Books rise as your pointer gets close.
- The book further down opens as you scroll. It's 96 pre-rendered frames drawn on a canvas.
- With reduced motion turned on, the scrolling book stays still.

It's plain HTML, CSS and JavaScript with no build step. To run it:

```sh
python3 -m http.server
```

Then open http://localhost:8000.

The contact form and DM buttons need `INSTAGRAM_HANDLE` and `FORM_KEY` filled in at the top of `main.js`.
