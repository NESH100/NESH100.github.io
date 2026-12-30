# How to update this website

Almost all text is in **`index.html`**. Open it in VS Code, press `Ctrl+F` and
search for the words in the table. Change only the text between the tags and
leave everything inside `< >` as it is.

## Where to change what

| What | File | Search for |
|---|---|---|
| Job title at the top | `index.html` | `class="role"` |
| Short intro below it | `index.html` | `Currently AI Developer` |
| Menu links | `index.html` | `aria-label="Main"` |
| Suggested questions | `index.html` | `class="try"` |
| Jobs | `index.html` | `id="experience"` |
| Projects | `index.html` | `id="projects"` |
| Degrees and courses | `index.html` | `id="education"` |
| Skills and languages | `index.html` | `id="skills"` |
| Location and contact links | `index.html` | `id="contact"` |
| Text shown by Google and in shared links | `index.html` | `name="description"` and `og:description` |
| Email address | `index.html` and `main.js` | `gmail.com` (change every match in both files) |
| CV behind "Download CV" | `files/Naresh_Prabhu_CV.pdf` | replace the file, keep the same name |
| Colours | `style.css` | `:root` (first lines) |
| Picture shown when the link is shared | `images/preview.png` | replace the file, 1200 x 630 pixels |

The large animated name is drawn by `main.js`. Changing it needs code changes,
not only new text.

## How a job or project is built

```html
<li>
  <div class="row">                      <!-- always visible -->
    <h3><button type="button" aria-expanded="false" aria-controls="p-new">Project name</button></h3>
    <p>A few words about it</p>
    <p class="by">Personal</p>
  </div>
  <div class="more" id="p-new">          <!-- opens on click -->
    <p class="sum">One sentence that explains it.</p>
    <ul>
      <li>First detail.</li>
      <li>Second detail.</li>
    </ul>
    <p class="by">Python, SQL</p>
    <p><a href="https://github.com/NESH100/repo-name">View the code on GitHub</a></p>
  </div>
</li>
```

- **Add a project:** paste this block between two other projects. Replace `p-new`
  in both places with a new short name that no other entry uses.
- **Remove one:** delete everything from its `<li>` to the matching `</li>`.
- **Add a detail:** copy one `<li>...</li>` line and change its text.
- **No code link:** delete the line with `View the code on GitHub`.

"Ask this page" reads its answers from the page, so it follows your changes. If
you change a project, click the suggested questions once to check the answers.

## Publish your changes

1. Save the file and open `index.html` in your browser to check it.
2. Run this in PowerShell:

   ```
   cd C:\Study\Projects\Website
   git add .
   git commit -m "Describe the change"
   git push
   ```

3. Both sites update by themselves, usually within a few minutes. Press
   `Ctrl+F5` if you still see the old version:
   - https://nesh100.github.io
   - https://92-6-83-26.sslip.io

`git add .` includes every changed file, and everything pushed is public. Keep
private files in `CV/`, which is never uploaded.

## Update your CV

1. Edit `CV/Naresh_Prabhu_CV_Europe.docx` in Word and save it as a PDF.
2. Copy the PDF to `files/` and name it exactly `Naresh_Prabhu_CV.pdf`.
3. Publish as above. The button needs no change.

The PDF is public and old versions stay in the GitHub history, so leave out your
phone number, home address and date of birth.

## Undo a mistake

- **Not committed yet:** `git restore index.html` brings back the last committed
  version. Your changes to that file since then are lost.
- **Already pushed:** `git revert HEAD` followed by `git push` undoes the last
  commit. If an editor opens, save and close it.
