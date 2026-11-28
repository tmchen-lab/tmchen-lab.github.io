# Editing the website

Once set up, anyone you invite can edit the site in a browser: log in, change a form, press
**Save**. About a minute later the live website shows the change.

All three services below are free.

---

## One-time setup (about 20 minutes)

### 1. Create a GitHub account
Go to [github.com/signup](https://github.com/signup). A group account (for example
`ncku-quantum-electronics`) is better than a personal one, because the site address uses
this name: `https://<account>.github.io/<repository>/`.

### 2. Put this folder on GitHub
The easiest way is the free **GitHub Desktop** app ([desktop.github.com](https://desktop.github.com)).

1. Sign in to GitHub Desktop with the account from step 1.
2. **File → Add Local Repository…** and choose this `site` folder.
   (It is already set up as a Git repository.)
3. Type a summary such as "First version" at the bottom left and click **Commit to main**.
4. Click **Publish repository**. Name it, for example, `website`.
   **Untick "Keep this code private"**: free GitHub Pages hosting needs a public repository.
   Everything in it is already public on the website anyway.

### 3. Turn on GitHub Pages
On github.com, open the repository, then **Settings → Pages**.
Under **Build and deployment → Source**, choose **GitHub Actions**.

Then open the **Actions** tab. If the "Build and publish" run is not already there, click it
and press **Run workflow**. When it shows a green tick, the site is live at the address shown
in **Settings → Pages**.

### 4. Connect the editor
1. Go to [app.pagescms.org](https://app.pagescms.org) and **Sign in with GitHub**.
2. When asked, **install the Pages CMS GitHub App** and give it access to the `website`
   repository only.
3. Open the repository. The editing menu (News, Publications, Team, …) appears on the left.

### 5. Invite editors
In Pages CMS, open **Collaborators** and add people by email. They do not need a GitHub
account.

### Optional: your own web address
To use an address like `quantum.phys.ncku.edu.tw` instead of the github.io one, ask the
department's IT staff to point it at GitHub Pages (a CNAME record to `<account>.github.io`).
Then enter it in **Settings → Pages → Custom domain**.

---

## Everyday editing

| To… | Open | Then |
| --- | --- | --- |
| Post news | **News** | **Add an item**. Fill in the date as `2026-03`, a short headline and the English text. Everything else is optional; news with a photo stands out on the timeline. |
| Add a paper | **Publications → Journal articles** | Add an item with the year. It is sorted by year automatically. |
| Add a member | **Team → Current members** | Add a person, choose their position, upload a portrait. The site sorts them by position. |
| Move someone to alumni | **Team** | Delete them from **Current members** and add them to one of the two **Alumni** lists. |
| Change a page photo | **Page photos** | Upload the new photo and describe it in one sentence (read aloud to blind visitors). |
| Change the address or phone | **Contact details and page intros** | |

Press **Save** when you are done. Each save is recorded on GitHub, so any change can be undone
from the repository's history.

**Small formatting tricks** in any text box:
- Subscript: `MoS<sub>2</sub>` gives MoS₂.
- Bold: `<b>137</b>`.

**Photos:**
- Portraits look best roughly 4:5 (portrait) and at least 600 pixels wide.
- Page photos should be at least 2000 pixels wide.
- Keep files under about 1 MB.
