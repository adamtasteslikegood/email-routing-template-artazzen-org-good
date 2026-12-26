# Artazzen catch-all Email Worker

Cloudflare sends unmatched mail for `*@artazzen.org` to this Worker. It forwards
each message to the verified inbox in `FORWARD_TO`. The Worker accepts any
envelope sender that passes Cloudflare's inbound checks. Enabled named rules
such as `admin`, `webmaster`, and `allisone` keep priority.

The Worker only handles email. The starter files in `public/` and `preview.png`
are excluded from the deployment. Workers.dev and preview URLs are disabled.

## Add another Artazzen domain

1. Check the domain's MX records and existing catch-all in Cloudflare. Enable
   [Email Routing](https://developers.cloudflare.com/email-service/email-routing/)
   for the zone and confirm it is ready. Changing MX records can interrupt
   delivery to an existing provider. A single MX target of `.` indicates the
   domain currently declines mail.
2. Check that the account has verified the destination in `vars.FORWARD_TO`.
   Keep `artazzen.com` on iCloud while it hosts the destination. The Worker
   rejects forwarding back into the incoming domain to avoid loops.
3. Append the new wildcard to the top-level `addresses` list in
   [wrangler.jsonc](./wrangler.jsonc). For example, to add `.art` while
   retaining `.org`, use the following setting.

   ```jsonc
   "addresses": ["*@artazzen.org", "*@artazzen.art"]
   ```

4. Run the checks and deploy below. Review the proposed routing changes.
   Removing an entry can remove a managed rule. Adding a domain with an
   existing catch-all can replace that rule. Check the live rules after
   deployment, even if the Worker upload succeeded.

All listed domains share one destination. To use a different inbox for another
domain, use a separate Wrangler config with a unique Worker name, its own
`addresses` list and its own verified `FORWARD_TO`. Wrangler applies the
[top-level addresses list](https://developers.cloudflare.com/email-service/configuration/email-routing-addresses/#configure-rules-with-wrangler)
across environments.

## Check and deploy

Use Node.js 22 or later and a Cloudflare account with access to the Worker and
the target zones. Run these commands in the template directory.

```sh
npm ci
npm run cf-typegen
npm test
npm run check
npx wrangler whoami
npm run deploy
npx wrangler email routing rules list artazzen.org
```

Repeat the rules check for every new domain. Confirm the catch-all is enabled
and points to the intended Worker. Confirm that named routes are unchanged.

For a [local email simulation](https://developers.cloudflare.com/email-service/observability/local-development/routing/),
run `npm run dev -- --local` and post a sample message to
`/cdn-cgi/local/email`. Wrangler prints the simulated destination. To verify
live delivery, send from an independent mailbox to a fresh, unlisted address
and check both the Email Routing activity log and the destination inbox.
