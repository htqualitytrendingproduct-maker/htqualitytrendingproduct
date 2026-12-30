# HT TrendLab V1.0 deployment

## GitHub
1. Extract the ZIP. Launch dist/index.html locally to try the demo before publishing.
2. Visit https://github.com/new and create a private repository named ht-trendlab. Use main as the default branch. Leave the initial README, license and gitignore unchecked.
3. Click uploading an existing file in the empty repository. Drag the extracted dist folder AND all three top-level files into GitHub at once. Commit to main.
4. Confirm that dist/index.html is directly accessible from the repository root. Avoid an extra enclosing folder.

## Cloudflare Pages
Publishing makes the frontend available to visitors. A private GitHub repository protects the repository, not access to the deployed site. The original ChatGPT login is separate. If access must be restricted, keep testing locally until you can protect production and previews with access controls.
1. Visit https://dash.cloudflare.com and choose Workers & Pages, Create application, then Pages and Import an existing Git repository. Choose GitHub and grant access to ht-trendlab.
2. Select main, framework None, build command exit 0, build output directory dist, root directory blank. Leave environment variables empty. Save and deploy.
3. On the assigned pages.dev URL, try the QC demo. Expect 30 results, mean 100.24%, one OOS. Test the VI language switch and export a PDF. Check the other demos before using your own data.
4. Future main commits trigger automatic deployments when enabled. Never commit workbooks, client data, reports, passwords, or credentials.
5. To link from HT Quality Consulting, append /?lang=vi&demo=spc to your published origin for the Vietnamese SPC demo. Use /?lang=en for the English landing page.

## Supabase
No Supabase account, database migration, or API key is required for V1.0. The page explicitly blocks outgoing API connections. Adding environment variables will not connect the app.
If shared accounts are later required, plan the integration with HTQC before creating a separate identity database. A future release must add Auth client code, allow only the required Supabase endpoint in the connection policy, configure exact redirect URLs, and use row-level security on any exposed tables. Only a publishable key belongs in browser code. Keep workbook analysis local.

## References
- https://developers.cloudflare.com/pages/get-started/git-integration/
- https://developers.cloudflare.com/pages/framework-guides/deploy-anything/
- https://supabase.com/docs/guides/api/api-keys
