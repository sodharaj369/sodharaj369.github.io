# sodharaj369.github.io

Personal resume & project showcase website for **Raj Sodha** (`sodharaj369`).

## Updating the résumé

Edit the résumé content in `resume.html`. The public résumé page and the site's PDF download buttons read from that page. Keep the content inside `#resume-content` and use headings, paragraphs, and lists for new entries.

`Raj-Sodha-Resume.pdf` is the fallback for visitors who cannot use JavaScript or load the PDF generator. Refresh it when you want the direct file URL and fallback to reflect a newer résumé.

## Deploy to GitHub Pages

1. On GitHub, create a new **public** repository named **`sodharaj369.github.io`**.
2. Push this folder to `main`:
   ```powershell
   git init
   git add .
   git commit -m "Initial resume showcase site"
   git branch -M main
   git remote add origin https://github.com/sodharaj369/sodharaj369.github.io.git
   git push -u origin main
   ```
3. In the repository on GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select **`main`** and **`/ (root)`**, then click **Save**.
5. Your site will be live at **https://sodharaj369.github.io**.
