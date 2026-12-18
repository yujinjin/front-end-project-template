/**
 * @file 应用级本地存储封装
 * @description 统一按应用名称隔离 localStorage 和 sessionStorage，并在隐私模式或存储异常时降级为日志提示。
 */
import logs from "./logs";
import config from "@/config";

class AppStorage {
    /** 应用级存储命名空间，避免不同项目共用同一 origin 时发生 key 冲突。 */
    private localStorageName: string;

    /**
     * 初始化应用级本地存储命名空间。
     */
    constructor() {
        this.localStorageName = config.appName + "_Storage";
    }

    /**
     * 读写或删除应用级本地存储字符串。
     * @param type 存储类型，0 表示 localStorage，1 表示 sessionStorage。
     * @param value 存储值；undefined 表示读取，null 或空字符串表示删除。
     * @returns 读取时返回存储字符串或 null；写入、删除、异常或环境不支持时无返回值。
     */
    storage(type: 0 | 1 = 0, value?: string) {
        if (typeof window === "undefined") {
            logs.warn("当前运行环境不支持本地存储");
            return;
        }
        try {
            const storage = type === 0 ? window.localStorage : window.sessionStorage;
            if (!storage) {
                // 隐私浏览器可能暴露 storage 对象但禁止实际读写，此时提示用户关闭无痕模式。
                // eslint-disable-next-line no-alert
                alert("您开启了秘密浏览或无痕浏览模式，请关闭!");
                return;
            }
            if (value === undefined) {
                return storage.getItem(this.localStorageName);
            } else if (value === null || value === "") {
                storage.removeItem(this.localStorageName);
            } else {
                storage.setItem(this.localStorageName, value);
            }
        } catch (error) {
            logs.warn(error);
        }
    }
}

// 实例化本地存储对象
let appStorageInstance: null | AppStorage = null;

/**
 * 根据业务 key 获取应用级本地存储数据。
 * @param key 存储业务对象 key；为空时返回整个应用存储对象。
 * @param type 存储类型，默认 0 表示 localStorage，1 表示 sessionStorage。
 * @returns 返回指定 key 的值或完整存储对象；解析失败时返回空对象或 undefined。
 */
export const getValue = function (key?: string | null, type: 0 | 1 = 0): any {
    // 延迟创建实例，避免模块加载阶段直接访问浏览器存储影响非浏览器环境。
    if (!appStorageInstance) {
        appStorageInstance = new AppStorage();
    }
    const localStorageContents = appStorageInstance.storage(type);
    // 损坏或过期的缓存不能阻塞页面启动，解析失败时使用空对象继续运行。
    let localStorageObject: Record<string, any> = {};
    if (localStorageContents) {
        try {
            localStorageObject = JSON.parse(localStorageContents);
        } catch (error) {
            logs.warn(error, localStorageContents);
        }
    }
    if (key) {
        return localStorageObject[key];
    }
    return localStorageObject;
};

/**
 * 设置或删除应用级本地存储中的业务值。
 * @param key 存储业务对象 key。
 * @param value 业务对象值；undefined、null 或空字符串表示删除该 key。
 * @param type 存储类型，默认 0 表示 localStorage，1 表示 sessionStorage。
 * @returns 无返回值；序列化或写入异常会记录日志。
 */
export const setValue = function (key: string, value?: any, type: 0 | 1 = 0): void {
    // 先读取完整对象再修改单个 key，保证同一应用命名空间中的其他缓存不被覆盖。
    const localStorageObject = getValue(undefined, type) || {};
    if (value === undefined || value === null || value === "") {
        if (Object.keys(localStorageObject).includes(key)) {
            delete localStorageObject[key];
        }
    } else {
        localStorageObject[key] = value;
    }
    try {
        appStorageInstance!.storage(type, JSON.stringify(localStorageObject));
    } catch (error) {
        logs.warn(error);
    }
};
