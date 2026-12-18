/**
 * @file 统一 HTTP 请求封装
 * @description 基于 Axios 统一处理请求配置、延迟全屏 Loading、响应提取和用户错误提示。
 */
import { type AxiosRequestHeaders, type AxiosRequestConfig, type InternalAxiosRequestConfig, type AxiosResponse, type AxiosError } from "axios";
import axios from "axios";
import { ElMessage } from "element-plus";
import loading from "@/plugins/loading";
import config from "@/config";
import logs from "@/services/logs";

export interface RequestConfig extends AxiosRequestConfig {
    /** 是否让请求层自动向用户显示错误提示。 */
    isShowError?: boolean;

    /** 是否提取统一响应中的 data，默认由请求层处理。 */
    isResultData?: boolean;

    /** 是否显示延迟全屏 Loading。 */
    isShowLoading?: boolean;

    /** 延迟 Loading 定时器句柄，仅由请求拦截器内部维护。 */
    showLoadingTimerId?: number;
}

// 拦截请求配置
export interface InternalRequestConfig extends InternalAxiosRequestConfig {
    /** 是否让请求层自动向用户显示错误提示。 */
    isShowError?: boolean;

    /** 是否提取统一响应中的 data，默认由请求层处理。 */
    isResultData?: boolean;

    /** 是否显示延迟全屏 Loading。 */
    isShowLoading?: boolean;

    /** 延迟 Loading 定时器句柄，仅由请求拦截器内部维护。 */
    showLoadingTimerId?: number;
}

// 请求接口返回的错误
export interface ResponseError {
    message?: string; // 返回的错误消息
    details?: any; // 返回详细错误消息对象
}

// 请求接口返回的结果数据
export interface ResponseData<T = any> {
    success: boolean;
    code?: string;
    error?: ResponseError;
    data: T;
}

// 请求接口响应返回数据
export interface HttpResponse<T = any> extends AxiosResponse {
    config: InternalRequestConfig;
    data: ResponseData<T> | T;
}

// 异常失败
export interface HttpError extends AxiosError {
    config: InternalRequestConfig;
    response?: HttpResponse;
}

/**
 * 创建一次带项目默认配置和统一拦截逻辑的 HTTP 请求。
 * @param requestConfig 单次请求配置，会覆盖默认 Axios 配置和自定义框架配置。
 * @returns 返回请求 Promise；成功时按 isResultData 返回业务 data、完整响应数据或 blob 响应，失败时返回 rejected Promise。
 */
export default function request<T>(requestConfig: RequestConfig): Promise<HttpResponse<T> | ResponseData<T> | T> {
    // 自定义非axios的配置
    const customerOptions = {
        // 是否让框架自动显示错误提示信息
        isShowError: true,
        //是否处理返回的response数据，默认系统框架会处理数据
        isResultData: true,
        // 是否显示loading加载
        isShowLoading: false
    };

    /**
     * 判断响应体是否为可读取字段的普通对象。
     * @param data 待判断的响应体。
     * @returns 是非数组对象时返回 true，否则返回 false。
     */
    const isResponseDataObject = function (data: unknown): data is Partial<ResponseData> {
        return !!data && typeof data === "object" && !Array.isArray(data);
    };

    /**
     * 构造统一的失败响应数据。
     * @param message 错误提示文案，可为空。
     * @param details 接口返回的原始错误详情或异常数据。
     * @returns 返回 success 为 false、data 为 null 的统一错误对象。
     */
    const createResponseError = function (message?: string, details?: any): ResponseData<null> {
        return {
            success: false,
            error: {
                message,
                details
            },
            data: null
        };
    };

    // 自定义拦截器配置
    const customerInterceptor = {
        /**
         * 请求发起前的总开关拦截点。
         * @returns 当前固定返回 resolved true，保留给业务扩展是否继续请求。
         */
        before: function () {
            return Promise.resolve(true);
        }, // 开始请求数据时的函数，返回Promise,如果是false就不再去请求数据
        request: {
            /**
             * 发送请求前处理 loading 等框架扩展配置。
             * @param axiosConfig Axios 内部请求配置。
             * @returns 返回处理后的请求配置。
             */
            before: function (axiosConfig: InternalRequestConfig) {
                //如果配置传入显示加载选项就显示加载项
                if (axiosConfig.isShowLoading === true) {
                    axiosConfig.showLoadingTimerId = window.setTimeout(() => {
                        delete axiosConfig.showLoadingTimerId;
                        loading.show();
                    }, 300);
                }
                return axiosConfig;
            },
            /**
             * 处理请求发送阶段的异常。
             * @param error Axios 请求异常对象。
             * @returns 返回 rejected Promise，并在存在配置时记录接口错误日志。
             */
            error: function (error: HttpError) {
                if (error.config) {
                    // 直接JSON error对象在app环境中会报错，现在只能做config、xhr实例
                    logs.warn("接口出错:" + JSON.stringify({ config: error.config }));
                }
                //请求错误时做些事
                return Promise.reject(error);
            }
        },
        response: {
            /**
             * 统一处理接口响应数据格式、业务成功失败和 loading 关闭逻辑。
             * @param response Axios 响应对象。
             * @returns 成功时返回业务数据、完整响应数据或 blob 响应；业务失败或格式异常时返回 rejected Promise。
             */
            before: function (response: HttpResponse) {
                // 延迟显示的 loading 在短请求返回前可能尚未创建，此时只取消定时器。
                if (response.config.isShowLoading === true) {
                    if (response.config.showLoadingTimerId) {
                        clearTimeout(response.config.showLoadingTimerId);
                    } else {
                        loading.hide();
                    }
                }
                if (response.config.responseType === "blob") {
                    return response;
                }
                const responseData = response.data as ResponseData | undefined;
                if (responseData?.success === true) {
                    return response.config.isResultData ? responseData?.data : response.data;
                }
                if (response.config.isShowError) {
                    ElMessage({
                        message: responseData?.error?.message || "很抱歉，服务出错，请稍后再试~",
                        type: "error"
                    });
                    logs.warn("接口出错:" + JSON.stringify(responseData));
                }
                return Promise.reject(responseData);
            },
            /**
             * 统一处理网络异常和非 2xx HTTP 状态响应。
             * @param error Axios 响应异常对象。
             * @returns 返回包含统一错误结构的 rejected Promise，并按配置展示错误提示。
             */
            error: function (error: HttpError) {
                // 请求错误时做些事
                const xhr: ResponseData = isResponseDataObject(error.response?.data) ? (error.response?.data as ResponseData) : createResponseError();
                let errorMessage = xhr.error?.details || xhr.error?.message;
                if (!errorMessage) {
                    switch (error.response?.status || error.request?.status) {
                        case 401:
                        case 403:
                            errorMessage = "当前账户信息有问题，请重新登录";
                            break;
                        case 404:
                            errorMessage = "没有找到该请求接口!";
                            break;
                        case 405:
                            errorMessage = "请求的资源不支持!";
                            break;
                        case 500:
                        case 502:
                            errorMessage = "服务器出错";
                            break;
                        case 503:
                            errorMessage = "哦～服务器宕机了";
                            break;
                        default:
                            errorMessage = "内部服务错误！";
                            break;
                    }
                    xhr.error = Object.assign({}, xhr.error || {}, { message: errorMessage });
                }
                logs.debug(errorMessage);
                //如果配置传入显示加载选项就显示加载项
                if (error.config?.isShowLoading === true) {
                    if (error.config.showLoadingTimerId) {
                        clearTimeout(error.config.showLoadingTimerId);
                    } else {
                        loading.hide();
                    }
                }
                if (error.config?.isShowError !== false) {
                    ElMessage({
                        message: errorMessage,
                        type: "error"
                    });
                }
                if (error.config) {
                    // 直接JSON error对象在app环境中会报错，现在只能做config、xhr实例
                    logs.warn("接口出错:" + JSON.stringify({ config: error.config, data: xhr }));
                }
                return Promise.reject(xhr);
            }
        }
    };
    // 自定义Axios配置项
    const customerAxiosOptions: RequestConfig = {
        // 将被添加到`url`前面，除非`url`是绝对的。
        baseURL: config.webApiDomain,
        //是发出请求时使用的请求方法
        method: "POST",
        //请求超时时间
        timeout: 60000,
        //服务器返回的数据类型
        responseType: "json",
        //定义允许的http响应内容的最大大小
        maxContentLength: 200000,
        transformRequest: [
            /**
             * 根据请求 Content-Type 序列化请求体。
             * @param data 原始请求数据；为空时原样返回。
             * @param headers 请求头，用于判断表单、文件或 JSON 提交方式。
             * @returns 返回 URL 编码字符串、FormData 原对象或 JSON 字符串。
             */
            function (data, headers: AxiosRequestHeaders) {
                if (!data) {
                    return data;
                }
                if (headers["Content-Type"] === "application/x-www-form-urlencoded") {
                    // 表单编码接口要求键值对格式，不能直接发送 JSON 字符串。
                    // 将数据转换为表单数据
                    const formData: Array<string> = [];
                    Object.keys(data).forEach(key => {
                        formData.push(encodeURIComponent(String(key)) + "=" + encodeURIComponent(String(data[key])));
                    });
                    return formData.join("&");
                } else if ((headers["Content-Type"] as string)?.indexOf("multipart/form-data") !== -1) {
                    // FormData 需要让浏览器自动补充 boundary，不能手动 JSON 序列化。
                    return data;
                }
                return JSON.stringify(data);
            }
        ],
        // `auth'表示应该使用 HTTP 基本认证，并提供凭据。
        // 这将设置一个`Authorization'头，覆盖任何现有的`Authorization'自定义头，使用`headers`设置。
        //auth: {},
        //指示是否跨站点访问控制请求,应该是用证书
        withCredentials: false,
        /**
         * 判断 HTTP 状态码是否应进入成功响应流程。
         * @param status HTTP 响应状态码。
         * @returns 2xx 状态码返回 true，其余状态码进入异常处理。
         */
        validateStatus: function (status) {
            return status >= 200 && status < 300; // default
        },
        //作为请求主体发送的数据,仅适用于请求方法“PUT”，“POST”和“PATCH”
        // data: {},
        //作为get请求数据参数对象
        params: {},
        //要发送的自定义 headers,{'X-Requested-With': 'XMLHttpRequest', 'Content-Type': 'application/x-www-form-urlencoded'},
        headers: {
            "Content-Type": "application/json;charset=UTF-8",
            "Access-Control-Allow-Origin": "*"
        }
    };
    const instance = axios.create(customerAxiosOptions);
    //添加请求拦截器
    instance.interceptors.request.use(
        /**
         * Axios 请求成功拦截器入口，转发到框架自定义请求前处理。
         * @param axiosConfig Axios 内部请求配置。
         * @returns 返回处理后的请求配置。
         */
        function (axiosConfig: InternalRequestConfig) {
            if (customerInterceptor.request && customerInterceptor.request.before) {
                return customerInterceptor.request.before(axiosConfig);
            }
            return axiosConfig;
        },
        /**
         * Axios 请求失败拦截器入口。
         * @param error Axios 请求异常对象。
         * @returns 返回自定义异常处理结果；未配置处理器时返回原异常。
         */
        function (error: HttpError) {
            if (customerInterceptor.request && customerInterceptor.request.error) {
                return customerInterceptor.request.error(error);
            }
            return error;
        }
    );

    //添加响应拦截器
    instance.interceptors.response.use(
        /**
         * Axios 响应成功拦截器入口，转发到统一响应处理。
         * @param response Axios 响应对象。
         * @returns 返回统一响应处理结果。
         */
        function (response: HttpResponse) {
            if (customerInterceptor.response && customerInterceptor.response.before) {
                return customerInterceptor.response.before(response);
            }
            return response;
        },
        /**
         * Axios 响应失败拦截器入口。
         * @param error Axios 响应异常对象。
         * @returns 返回自定义异常处理结果；未配置处理器时无返回值。
         */
        function (error: HttpError) {
            if (customerInterceptor.response && customerInterceptor.response.error) {
                return customerInterceptor.response.error(error);
            }
        }
    );
    return instance(Object.assign({}, customerOptions, requestConfig));
}
