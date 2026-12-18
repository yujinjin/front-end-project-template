/**
 * @file 项目级枚举
 * @description 集中定义运行环境和日志级别，避免业务代码直接依赖字符串或数字字面量。
 */

/** 当前项目编译环境 */
export enum BuildEnv {
    /** 开发环境，允许输出完整调试日志。 */
    DEVELOPMENT = "development",

    /** 生产环境，仅输出错误及更高等级日志。 */
    PRODUCTION = "production"
}

/** 日志级别 */
export enum LogLevels {
    /** 调试信息。 */
    DEBUG = 0,

    /** 一般运行信息。 */
    INFO = 1,

    /** 可恢复的异常或告警。 */
    WARN = 2,

    /** 影响当前操作的错误。 */
    ERROR = 3,

    /** 需要重点关注的致命错误。 */
    FATAL = 4
}
