export default {
	async email(message, env) {
		// Cloudflare matches the recipient against Wrangler's addresses before
		// invoking this handler. Never derive the destination from the message.
		const destination = env.FORWARD_TO?.trim();
		if (!destination || !/^[^@\s,;]+@[^@\s,;]+$/.test(destination)) {
			message.setReject("Email routing is not configured");
			return;
		}

		// Don't feed a message back into the same domain's catch-all.
		const domain = destination.slice(destination.indexOf("@")).toLowerCase();
		if (message.to.toLowerCase().endsWith(domain)) {
			message.setReject("Email routing loop prevented");
			return;
		}

		await message.forward(destination);
	},
} satisfies ExportedHandler<Env>;
