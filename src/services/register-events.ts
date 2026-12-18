/**
 * @file 全局事件注册入口
 * @description 将登录和退出登录事件接入统一事件 store，具体跳转逻辑由业务按项目需要补充。
 */
import { type Router } from "vue-router";
import { eventsStore, storageStore } from "@/stores";

/**
 * 注册应用级全局事件处理器。
 * @param router 当前 Vue Router 实例，供登录跳转等事件处理使用。
 * @returns 无返回值；会向事件 store 注册登录和退出登录事件回调。
 */
export default function (router: Router) {
    const events = eventsStore();

    const storage = storageStore();

    // 去定义跳转登录函数方法
    /**
     * 处理跳转登录事件。
     * @param toFullPath 登录成功后期望回到的完整路由路径。
     * @returns 无返回值；当前仅保留业务实现入口。
     */
    const gotoLogin = function (toFullPath?: string) {
        // 当前路由信息放在URL上，方便登录回来时自动打开
        if (!toFullPath) {
            toFullPath = router.currentRoute.value.fullPath;
        }
        router.push({ name: "login", query: { toFullPath: encodeURIComponent(toFullPath) } });
    };

    /**
     * 处理退出登录事件。
     * @returns 无返回值；当前仅保留清理登录态和跳转的业务实现入口。
     */
    const gotoLogout = function () {
        // 清理本地存储登录信息或者设置当前登录的信息为失效状态
        storage.logout();
        router.push({ name: "login" });
    };

    // 登录和退出事件统一注册到 store，页面只需触发事件，不直接依赖具体处理函数。
    events.on({
        eventName: "gotoLogin",
        callback: gotoLogin
    });

    events.on({
        eventName: "gotoLogout",
        callback: gotoLogout
    });
}
