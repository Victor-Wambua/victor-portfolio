# CV source

`cv.html` is the source of `../Victor-Wambua-CV.pdf` (A4, two pages). Edit it, then print it to PDF with Chrome from this folder:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer \
  --print-to-pdf=../Victor-Wambua-CV.pdf "file://$PWD/cv.html"
```

Check it is still two pages (`pdfinfo ../Victor-Wambua-CV.pdf`).
