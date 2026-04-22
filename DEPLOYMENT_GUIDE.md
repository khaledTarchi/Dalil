# Dalil Deployment Guide

Here is a step-by-step guide to uploading your code to GitHub and hosting it live on Render.

## 1. Uploading to GitHub

If you haven't already initialized Git in your project folder, run the following commands in your terminal:

```bash
# Initialize a new Git repository
git init

# Add all project files (except those blocked by .gitignore)
git add .

# Save the changes
git commit -m "Initial commit for Dalil PWA"
```

Next, follow these steps to upload it to GitHub:
1. Go to [GitHub](https://github.com/) and log in (or sign up).
2. Click the **"+" icon** in the top right and select **"New repository"**.
3. Name your repository (e.g., `dalil-startup`). Leave settings on default and click **"Create repository"**.
4. Copy the two commands listed under *"…or push an existing repository from the command line"*. They will look like this:
   ```bash
   git remote add origin https://github.com/khaledTarchi/Dalil.git
   git branch -M main
   git push -u origin main
   ```
5. Paste and run those commands in your terminal. This pushes your code to GitHub.

> **Note:** Make sure your project includes a `requirements.txt` (Your codebase already has one, which is excellent). This file is required for Render to know which Python packages to install.

---

## 2. Hosting the Website on Render

Render.com is a robust and free platform for hosting Flask applications.

1. Create an account at [Render](https://render.com/) and link it to your GitHub account.
2. In the Render Dashboard, click **New +** and choose **"Web Service"**.
3. Choose **"Build and deploy from a Git repository"** and select your `dalil-startup` GitHub repository.
4. Set the following configurations:
   - **Name**: `dalil-startup` (or any unique name you prefer)
   - **Environment**: Python 3
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn app:application` *(Note: if you don't have gunicorn, you'll need to run `pip install gunicorn` and `pip freeze > requirements.txt` locally before pushing to GitHub)*
   - **Instance Type**: Free tier
5. Click **Create Web Service**. 

Render will now download your code, install the dependencies, and start your web server. It will take a few minutes. Once complete, you will receive a free `https://dalil-startup.onrender.com` URL.

---

## Why are you seeing "Running on" twice and a poorly designed website?

You noticed two strange behaviors during local development. Both of these are actually **intended features**, but they can be confusing!

### 1. "Running on" prints twice in your terminal
Because Flask is running in **Debug Mode** (`app.run(debug=True)`), it uses a tool called the "Werkzeug Reloader". The reloader starts a master process to monitor your files for changes, and then spins up a *second* child process to actually run the app. Because of this, the `print()` statement in your `app.py` gets executed twice. This is completely normal and helps you out so you don't have to restart the server every time you make a change. 

### 2. The browser initially loads an old design
Your application is an advanced Progressive Web App (PWA). It uses a **Service Worker** (`static/service-worker.js`) to achieve near-instant loading times and offline support by caching the website. 
When you make a change to the design, your browser still aggressively loads the *old* cached version on your first visit, but it silently updates the cache in the background. When you reload the page a second time, you see the beautifully updated website.

**Pro-Tip for Development:**
To prevent this caching issue while you are actively writing code, open your browser's Developer Tools (F12 or Right Click -> Inspect). Go to the **Network** tab, and check the box that says **Disable cache**. As long as that panel is open, you will always see your newest code immediately!
