---
title: "Payload CMS on Cloudflare Workers: the sharp edges"
zhTitle: Payload 跑在 Cloudflare Workers 的幾個坑
slug: payload-on-workers
zhSlug: payload-on-workers
excerpt: Custom logger, skipSafeFetch, and why GraphQL is off the table.
zhExcerpt: 自訂 logger、skipSafeFetch，以及為什麼不用 GraphQL。
category: notes
tags: [performance]
cover: payload-on-workers-cover.webp
ogImage: payload-on-workers-og.webp
coverAlt: Scattered dark indigo ink blocks on washi paper, a vermilion AF seal at the lower right.
publishedAt: 2026-12-16T10:00:00.000Z
sourcePath: apps/web/payload.config.ts
status: published
---

Running Payload on Workers works, but three edges bite in production.


## Where this effect lives

There is no visual demo for this one: it is the platform configuration of this site itself, with the media collection's `skipSafeFetch` and a custom logger wired for Cloudflare Workers. Every page you read is served through that setup on Cloudflare Workers + D1 + R2. Want to know how it is made? Browse the [inspiration library](/inspiration).

## 1. The default logger writes to fs

Payload's default `pino-pretty` transport calls `fs.write`, which Workers does not implement. Pass a plain pino logger instead; JSON on stdout is picked up by Workers observability.

## 2. Media uploads need skipSafeFetch

Workers' SSRF protection blocks the media collection's fetch of its own upload URL. `skipSafeFetch: true` on the collection is the documented workaround.

## 3. Password hashing iterations

Workers cannot run 600,000 PBKDF2 iterations. Set `auth.passwordHashIterations: 100_000` in the Payload config, or first-user registration fails with `InvalidConfiguration`.

## And GraphQL

Use the REST and Local APIs. GraphQL on Workers is not guaranteed to work, and nothing here needs it. [The ink scene article](/blog/ink-scene-threejs) covers the rendering side of the same Workers constraints.

<!--:zh-TW-->

Payload 跑在 Workers 上是可行的，但有三個邊角在正式環境會咬人。


## 這個效果做在哪裡

這篇沒有可玩的視覺展示——它是本站自己的平台設定，media collection 的 `skipSafeFetch` 與自訂 logger 都接在這裡。你正在讀的每一頁，都是透過這套 Cloudflare Workers + D1 + R2 設定提供的。想知道怎麼做？可以參考[靈感庫](/inspiration)。

## 1. 預設 logger 會寫 fs

Payload 預設的 `pino-pretty` transport 會呼叫 `fs.write`，而 Workers 沒有實作。改傳一個普通的 pino logger；stdout 的 JSON 會被 Workers observability 收走。

## 2. 媒體上傳需要 skipSafeFetch

Workers 的 SSRF 保護會擋下 media collection 對自己上傳 URL 的 fetch。在 collection 上加 `skipSafeFetch: true` 是官方文件給的解法。

## 3. 密碼雜湊迭代次數

Workers 跑不了 600,000 次 PBKDF2 迭代。在 Payload 設定裡設 `auth.passwordHashIterations: 100_000`，否則首次註冊會以 `InvalidConfiguration` 失敗。

## 還有 GraphQL

用 REST 與 Local API。GraphQL 在 Workers 上不保證可用，而這裡也不需要它。[墨暈場景那篇](/zh-TW/blog/墨暈場景) 講的是同一組 Workers 限制在繪製面的對應問題。
