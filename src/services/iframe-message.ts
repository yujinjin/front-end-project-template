/**
 * @file iframe 消息通信服务
 * @description 通过 postMessage 与中台父窗口通信，校验消息来源并管理回调生命周期。
 */
import logs from "./logs";

// 中台系统当前页面的唯一标识
let iframeId: string;

interface MessageData {
    eventType?: string;
    callbackId?: string;
    value?: any;
}

interface CallbackItem {
    callback: (value: any) => any;
    timerId: number;
}

// 回调函数集合（页面发送消息后，中台返回的结果）
const callbackFunctions: Record<string, CallbackItem> = {};
let callbackIndex = 0;

// 父级框架首次下发 iframeId 时记录来源，后续通信只允许该来源。
let trustedParentOrigin = "";

// 防止重复初始化导致同一个消息被多个监听器处理。
let isInitialized = false;

/**
 * 判断跨窗口消息数据是否为可读取字段的普通对象。
 * @param data 待判断的消息数据。
 * @returns 是非数组对象时返回 true，否则返回 false。
 */
const isMessageData = function (data: unknown): data is MessageData {
    return !!data && typeof data === "object" && !Array.isArray(data);
};

/**
 * 清理指定回调及其超时定时器。
 * @param callbackId 回调函数唯一标识。
 * @returns 无返回值；回调不存在时不做处理。
 */
const clearCallback = function (callbackId: string) {
    if (!callbackFunctions[callbackId]) {
        return;
    }
    clearTimeout(callbackFunctions[callbackId].timerId);
    delete callbackFunctions[callbackId];
};

/**
 * 接收并处理来自可信父级框架的 postMessage 消息。
 * @param event 浏览器消息事件。
 * @returns 无返回值；来源不可信、结构异常或事件类型不匹配时直接忽略。
 */
const receiveMessage = function (event: MessageEvent) {
    if (!event.source || (event.source !== window.parent && event.source !== window.top)) {
        return;
    }
    if (!isMessageData(event.data) || typeof event.data.eventType !== "string") {
        return;
    }
    if (trustedParentOrigin && event.origin !== trustedParentOrigin) {
        return;
    }
    if (event.data.eventType === "setIframeId") {
        if (typeof event.data.value === "string") {
            iframeId = event.data.value;
            trustedParentOrigin = event.origin;
        }
    } else if (event.data.eventType === "callback" && typeof event.data.callbackId === "string" && callbackFunctions[event.data.callbackId]) {
        const callbackId = event.data.callbackId;
        const callbackItem = callbackFunctions[callbackId];
        // 先清理一次性回调，再执行业务函数，避免回调重入或异常时残留状态。
        clearCallback(callbackId);
        callbackItem.callback(event.data.value);
    }
};

/**
 * 向已建立信任的父级窗口发送消息。
 * @param data 消息体，必须包含字符串类型 eventType。
 * @returns 无返回值；目标窗口、消息结构或可信来源异常时仅记录警告。
 */
const sendMessage = function (data: MessageData) {
    if (!isMessageData(data) || typeof data.eventType !== "string" || !window.top) {
        logs.warn("消息发送失败，目标窗口或消息结构异常");
        return;
    }
    if (!trustedParentOrigin) {
        logs.warn("消息发送失败，未获取到可信父级来源");
        return;
    }
    window.top.postMessage(data, trustedParentOrigin);
};

/**
 * 注册一次跨窗口通信回调并生成唯一回调 ID。
 * @param callback 父级框架回传 callback 事件时执行的回调函数。
 * @returns 返回回调 ID；超过 30 秒未收到回调会自动清理。
 */
const generateCallbackId = function (callback: (value: any) => any) {
    const callbackId = Date.now() + "_" + ++callbackIndex;
    callbackFunctions[callbackId] = {
        callback,
        timerId: window.setTimeout(() => {
            clearCallback(callbackId);
        }, 30000)
    };
    return callbackId;
};

export default {
    /**
     * 初始化 iframe 通信监听。
     * @returns 无返回值；会在 window 上注册 message 事件监听。
     */
    init() {
        if (isInitialized) {
            return;
        }
        window.addEventListener("message", receiveMessage, false);
        isInitialized = true;
    },
    /**
     * 通知父级框架打开新的 tab 页面。
     * @param params 新页面参数。
     * @param params.url 页面地址。
     * @param params.title 页面标题。
     * @param params.pageId 指定生成的 tab page ID；不传时由父级框架处理。
     * @returns 无返回值；未获取当前 iframeId 时仅记录错误并中止发送。
     */
    openNewTabPage({ url, title, pageId }: { url: string; title: string; pageId?: string }) {
        if (!iframeId) {
            logs.error("未获取到当前页面唯一标识，请检查框架引用时机");
            return;
        }
        sendMessage({
            eventType: "openNewTabPage",
            value: { url, title, iframeId, pageId }
        });
    },
    /**
     * 通知父级框架关闭指定 tab 页面，未指定时关闭当前页面。
     * @param id 指定 tab page 的 ID；为空时使用当前 iframeId。
     * @returns 无返回值；无法确定关闭目标时仅记录错误并中止发送。
     * @description 如需关闭其他 tab，需要业务侧在打开页面时指定 ID，或通过 sessionStorage 等方式共享 ID。
     */
    closeTabPage(id?: string) {
        if (!id) {
            id = iframeId;
        }
        if (!id) {
            logs.error("未获取到当前页面唯一标识，请检查框架引用时机");
            return;
        }
        sendMessage({
            eventType: "closeTabPage",
            value: id
        });
    },
    /**
     * 通知父级框架跳转到指定 tab 页面。
     * @param params 跳转参数。
     * @param params.pageId 目标 tab ID。
     * @param params.callback 父级框架返回跳转结果时执行的回调。
     * @returns 无返回值；未获取当前 iframeId 时仅记录错误并中止发送。
     */
    gotoTabPage({ pageId, callback }: { pageId: string; callback: (value: boolean) => void }) {
        if (!iframeId) {
            logs.error("未获取到当前页面唯一标识，请检查框架引用时机");
            return;
        }
        sendMessage({
            eventType: "gotoTabPage",
            value: { pageId, iframeId, callbackId: generateCallbackId(callback) }
        });
    },
    /**
     * 通知父级框架当前登录 token 已过期。
     * @returns 无返回值；未获取当前 iframeId 时仅记录错误并中止发送。
     */
    loginTokenExpired() {
        if (!iframeId) {
            logs.error("未获取到当前页面唯一标识，请检查框架引用时机");
            return;
        }
        sendMessage({
            eventType: "loginTokenExpired",
            value: iframeId
        });
    },
    /**
     * 销毁 iframe 通信监听并清理所有待回调任务。
     * @returns 无返回值；会移除 message 监听、清空回调和可信来源。
     */
    destroy() {
        window.removeEventListener("message", receiveMessage);
        Object.keys(callbackFunctions).forEach(clearCallback);
        trustedParentOrigin = "";
        iframeId = "";
        isInitialized = false;
    }
};
