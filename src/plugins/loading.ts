/**
 * @file 全局 Loading 插件
 * @description 维护全屏 Loading 单例和引用计数，确保并发请求结束前遮罩不会提前关闭。
 */
import { type LoadingOptions, ElLoading } from "element-plus";
import logs from "@/services/logs";

let loadingInstance: any = null;
let showTimes = 0;

export default {
    /**
     * 显示全局全屏 loading，支持多次 show 后按次数关闭。
     * @param options Element Plus Loading 配置；fullscreen 会被强制设为 true。
     * @returns 无返回值；会增加显示计数并按需创建 loading 实例。
     */
    show(options?: LoadingOptions) {
        ++showTimes;
        logs.debug(showTimes, "showLoading");
        if (loadingInstance) {
            return;
        }
        loadingInstance = ElLoading.service({ ...options, fullscreen: true });
    },

    /**
     * 隐藏全局 loading。
     * @returns 无返回值；仅当 hide 次数抵消所有 show 次数后才真正关闭实例。
     */
    hide() {
        --showTimes;

        if (showTimes < 0) {
            logs.debug("hideLoading次数异常，当前showTimes：" + showTimes);
            showTimes = 0;
        }

        if (loadingInstance && showTimes <= 0) {
            loadingInstance.close();
            loadingInstance = null;
        }
    }
};
