/**
 * @file 运行时日志服务
 * @description 按构建环境和日志级别输出调试信息，生产环境默认抑制低级别日志。
 */
import { LogLevels, BuildEnv } from "@/services/enums";
import config from "@/config";

/** 日志 */
export interface Logs {
    debug(...contents: any[]): void;
    info(...contents: any[]): void;
    warn(...contents: any[]): void;
    error(...contents: any[]): void;
    fatal(...contents: any[]): void;
}

class Log {
    private level: LogLevels;

    /**
     * 根据当前构建环境初始化日志输出级别。
     */
    constructor() {
        if (config.buildEnv === BuildEnv.DEVELOPMENT) {
            this.level = LogLevels.DEBUG;
        } else {
            this.level = LogLevels.ERROR;
        }
    }

    /**
     * 按日志级别输出内容到浏览器控制台。
     * @param logLevel 当前日志级别。
     * @param contents 待输出的日志内容。
     * @returns 无返回值；控制台不可用或级别低于当前阈值时不输出。
     */
    print(logLevel: LogLevels, ...contents: any[]) {
        if (!window.console || !window.console.log) {
            return;
        }
        if (logLevel < this.level) {
            return;
        }
        // 避免被代码打包把console的代码删除，同时eslint 配置不要使用console
        window["console"]["log"](...contents);
    }
}
const log = new Log();
export default {
    /**
     * 输出 debug 级别日志。
     * @param contents 待输出的日志内容。
     * @returns 无返回值；生产环境默认不输出。
     */
    debug(...contents: any[]) {
        log.print(LogLevels.DEBUG, "DEBUG: ");
        log.print(LogLevels.DEBUG, ...contents);
    },

    /**
     * 输出 info 级别日志。
     * @param contents 待输出的日志内容。
     * @returns 无返回值；低于当前日志阈值时不输出。
     */
    info(...contents: any[]) {
        log.print(LogLevels.INFO, "INFO: ");
        log.print(LogLevels.INFO, ...contents);
    },

    /**
     * 输出 warn 级别日志。
     * @param contents 待输出的日志内容。
     * @returns 无返回值；低于当前日志阈值时不输出。
     */
    warn(...contents: any[]) {
        log.print(LogLevels.WARN, "WARN: ");
        log.print(LogLevels.WARN, ...contents);
    },

    /**
     * 输出 error 级别日志。
     * @param contents 待输出的日志内容。
     * @returns 无返回值。
     */
    error(...contents: any[]) {
        log.print(LogLevels.ERROR, "ERROR: ");
        log.print(LogLevels.ERROR, ...contents);
    },

    /**
     * 输出 fatal 级别日志。
     * @param contents 待输出的日志内容。
     * @returns 无返回值。
     */
    fatal(...contents: any[]) {
        log.print(LogLevels.FATAL, "FATAL: ");
        log.print(LogLevels.FATAL, ...contents);
    }
};
