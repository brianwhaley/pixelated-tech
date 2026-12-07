 

import { handlePixelatedProxy } from "@pixelated-tech/components/server";
import type { NextRequest } from "next/server";

export function proxy(req: NextRequest) {
	const response = handlePixelatedProxy(req);

	// Press-release syndication partners may embed Manning Metalworks content.
	response.headers.delete("X-Frame-Options");
	const contentSecurityPolicy = response.headers.get("Content-Security-Policy");
	if (!contentSecurityPolicy) {
		throw new Error("Expected Content-Security-Policy header from the shared proxy handler");
	}
	response.headers.set(
		"Content-Security-Policy",
		contentSecurityPolicy.replace("frame-ancestors 'none'", "frame-ancestors *"),
	);

	return response;
}

// Limit middleware to page routes (avoid _next static, api, etc.)
export const config = {
	matcher: ["/((?!_next/image|_next/static|api|favicon.ico).*)"],
};
