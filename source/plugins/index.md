---
title: 效率工具与插件导航
date: 2026-03-04 14:30:02
updated: 2026-12-02 15:30:00
layout: page
description: 整理 Skyline 日常高频使用的 SSH 终端工具、服务器运维面板、软路由固件与跨平台开源客户端，附官方开源地址与配套教程链接。
keywords: SSH工具,Tabby,Termius,3x-ui,iStoreOS,PassWall2,v2rayN,Clash Verge,运维工具推荐
comments: false
aside: true
---

这里整理了我在撰写教程和日常服务器/软路由运维中最常用的开源项目与效率工具，全部提供官方渠道入口，避免误下第三方篡改包。

---

## 💻 SSH 终端与服务器管理

| 工具名称 | 支持平台 | 核心亮点 | 官方地址 |
| :--- | :--- | :--- | :--- |
| **Tabby** | Windows / macOS / Linux | 开源高颜值现代终端，内置 SFTP 文件传输与丰富插件生态 | [GitHub](https://github.com/Eugeny/tabby) |
| **Termius** | 全平台 (含 iOS / Android) | 多端加密同步主机配置与密钥，移动端运维体验极佳 | [官网](https://termius.com/) |
| **FinalShell / Electerm** | Windows / macOS / Linux | 支持实时系统资源监控与可视化文件管理（Electerm 完全开源） | [Electerm GitHub](https://github.com/electerm/electerm) |

---

## 🛠️ 服务端面板与证书工具

| 项目名称 | 用途说明 | 配套教程 | 官方仓库 |
| :--- | :--- | :--- | :--- |
| **3X-UI** | 维护活跃的 Xray 可视化管理面板，支持 VLESS REALITY、多用户统计与 TLS 管理 | [3x-ui HTTPS 解决教程](/2026/08/14/3x-ui-site-connection-not-secure-https-ssl-fix/) | [GitHub](https://github.com/MHSanaei/3x-ui) |
| **acme.sh** | 纯 Shell 编写的 ACME 客户端，支持 Let's Encrypt / ZeroSSL 自动申请与续期 | [SSL 证书配置详解](/2026/08/14/3x-ui-site-connection-not-secure-https-ssl-fix/) | [GitHub](https://github.com/acmesh-official/acme.sh) |
| **Skyline 测评脚本** | 一键执行服务器网络与基础性能测评 | [查看快捷命令](/script/) | [脚本页面](/script/) |

---

## 📡 软路由系统与网络插件

| 项目名称 | 适用场景 | 配套教程 | 官方地址 |
| :--- | :--- | :--- | :--- |
| **iStoreOS** | 基于 OpenWrt 的易用软路由固件，界面友好、内置应用商店 | [R76S iStoreOS 实战](/2026/09/03/r76s-istoreos-passwall2-vless-reality-vision-guide/) | [官网](https://www.istoreos.com/) |
| **PassWall2** | OpenWrt 透明代理与分流插件，轻量稳定，原生支持 Xray VLESS REALITY Vision | [PassWall2 安装配置全流程](/2026/09/03/r76s-istoreos-passwall2-vless-reality-vision-guide/) | [GitHub](https://github.com/Openwrt-Passwall/openwrt-passwall2) |

---

## 📱 常用跨平台客户端参考

| 客户端 | 适用平台 | 支持协议 | 官方项目 |
| :--- | :--- | :--- | :--- |
| **v2rayN** | Windows / Linux / macOS | VLESS REALITY / Xray / sing-box | [GitHub](https://github.com/2dust/v2rayN) |
| **Clash Verge Rev** | Windows / macOS / Linux | Mihomo (Clash Meta) 内核 | [GitHub](https://github.com/clash-verge-rev/clash-verge-rev) |
| **v2rayNG** | Android | VLESS REALITY / Vision / Xray | [GitHub](https://github.com/2dust/v2rayNG) |
| **Shadowrocket** | iOS / iPadOS | VLESS REALITY / Hysteria2 / Trojan 等 | App Store（海外区） |
