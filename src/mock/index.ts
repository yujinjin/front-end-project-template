/**
 * @file 开发环境 Mock 注册入口
 * @description 集中注册示例接口 Mock，仅在开发环境使用，避免业务页面依赖真实服务才能演示。
 */
import Mock, { type MockjsRequestOptions } from "mockjs";
import common from "./common";
import demo from "./demo";
import config from "@/config";

[...common, ...demo].forEach(mockItem => {
    /**
     * 统一注册单个 mock 接口并兼容 GET 查询参数。
     * @param request Mock.js 请求对象，包含 body、type 和 url。
     * @returns 返回当前 mock 接口 data 方法生成的模拟响应。
     */
    Mock.mock(RegExp(config.webApiDomain + mockItem.url + "(\\?(\\w+=.*)+)?$"), mockItem.type, function ({ body, type, url }) {
        if (type.toLowerCase() === "get") {
            body = body || {};
            try {
                // 优先使用 URL API 解析查询参数，避免手工拆分时遗漏编码和重复参数。
                const requestUrl = new URL(url, window.location.origin);
                requestUrl.searchParams.forEach((value, key) => {
                    body[key] = value;
                });
            } catch {
                // 非标准 URL 或旧运行环境无法使用 URL API 时，退回兼容解析路径。
                const queryIndex = url.indexOf("?");
                if (queryIndex !== -1) {
                    new URLSearchParams(url.substring(queryIndex + 1)).forEach((value, key) => {
                        body[key] = value;
                    });
                }
            }
        }
        return mockItem.data({ body } as MockjsRequestOptions);
    });
});
