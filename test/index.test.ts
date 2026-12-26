import { env } from "cloudflare:workers";
import { describe, expect, it, vi } from "vitest";
import worker from "../src/index";

function incoming(to: string, from = "someone@outside.example") {
	return {
		from,
		to,
		forward: vi
			.fn<ForwardableEmailMessage["forward"]>()
			.mockResolvedValue({ messageId: "test" }),
		setReject: vi.fn<ForwardableEmailMessage["setReject"]>(),
	} as unknown as ForwardableEmailMessage;
}

describe("Email Routing catch-all", () => {
	it.each([
		["unlisted@artazzen.org", "first@outside.example"],
		["artist+studio@ARTAZZEN.ORG", "second@example.net"],
		["bounces@artazzen.org", ""],
	])("forwards %s regardless of envelope sender", async (to, from) => {
		const message = incoming(to, from);
		await worker.email(message, env);

		expect(message.forward).toHaveBeenCalledExactlyOnceWith(env.FORWARD_TO);
		expect(message.setReject).not.toHaveBeenCalled();
	});

	it("works with another routed domain and verified inbox", async () => {
		const message = incoming("gallery@artazzen.art");
		await worker.email(message, { FORWARD_TO: "  art@inbox.example " });

		expect(message.forward).toHaveBeenCalledExactlyOnceWith("art@inbox.example");
	});

	it.each([undefined, "", "   ", "missing-domain", "a@example.org,b@example.org"])(
		"rejects invalid forwarding configuration (%s)",
		async (destination) => {
			const message = incoming("unlisted@artazzen.org");
			await worker.email(message, { FORWARD_TO: destination } as Env);

			expect(message.setReject).toHaveBeenCalledOnce();
			expect(message.forward).not.toHaveBeenCalled();
		},
	);

	it("rejects a route back into the destination domain", async () => {
		const message = incoming("another@INBOX.example");
		await worker.email(message, { FORWARD_TO: "owner@inbox.example" });

		expect(message.setReject).toHaveBeenCalledOnce();
		expect(message.forward).not.toHaveBeenCalled();
	});

	it("propagates forwarding failures", async () => {
		const message = incoming("unlisted@artazzen.org");
		vi.mocked(message.forward).mockRejectedValue(new Error("forward failed"));

		await expect(worker.email(message, env)).rejects.toThrow("forward failed");
		expect(message.forward).toHaveBeenCalledOnce();
	});

	it("exposes no HTTP setup page", () => {
		expect(worker).not.toHaveProperty("fetch");
	});
});
