/**
 * @file 应用级事件 store
 * @description 同时支持常驻监听和一次性监听，事件触发后仅清理一次性回调。
 */
import { defineStore } from "pinia";

export default defineStore("events", {
    /**
     * 创建事件 store 的初始状态。
     * @returns 返回常驻事件和一次性事件的回调集合。
     */
    state: () => ({
        events: <Record<string, Array<(...args: any[]) => any>>>{},
        onceEvents: <Record<string, Array<(...args: any[]) => any>>>{}
    }),

    actions: {
        /**
         * 绑定可重复触发的全局事件回调。
         * @param params 事件绑定参数。
         * @param params.eventName 事件名称。
         * @param params.callback 事件触发时执行的回调函数。
         * @returns 无返回值；同一回调可被重复注册。
         */
        on({ eventName, callback }: { eventName: string; callback: (...args: any[]) => any }) {
            if (!this.events[eventName]) {
                this.events[eventName] = [];
            }
            this.events[eventName].push(callback);
        },
        /**
         * 绑定仅触发一次的全局事件回调。
         * @param params 事件绑定参数。
         * @param params.eventName 事件名称。
         * @param params.callback 首次触发时执行的回调函数。
         * @returns 无返回值；触发后该事件的一次性回调集合会被清理。
         */
        once({ eventName, callback }: { eventName: string; callback: (...args: any[]) => any }) {
            if (!this.onceEvents[eventName]) {
                this.onceEvents[eventName] = [];
            }
            this.onceEvents[eventName].push(callback);
        },
        /**
         * 解除指定事件回调。
         * @param params 事件解绑参数。
         * @param params.eventName 事件名称。
         * @param params.callback 需要移除的回调函数引用。
         * @returns 无返回值；事件或回调不存在时不做处理。
         */
        off({ eventName, callback }: { eventName: string; callback: (...args: any[]) => any }) {
            let callbacks = this.events[eventName];
            if (callbacks) {
                callbacks.find(function (value, index) {
                    if (value === callback) {
                        callbacks.splice(index, 1);
                        return true;
                    }
                });
            }
            callbacks = this.onceEvents[eventName];
            if (callbacks) {
                callbacks.find(function (value, index) {
                    if (value === callback) {
                        callbacks.splice(index, 1);
                        return true;
                    }
                });
            }
        },
        /**
         * 触发指定全局事件。
         * @param params 事件触发参数。
         * @param params.eventName 事件名称。
         * @param params.args 传递给回调函数的参数列表，默认空数组。
         * @returns 无返回值；普通回调会保留，一次性回调执行后会被清理。
         */
        trigger({ eventName, args = [] as Array<any> }: { eventName: string; args?: Array<any> }) {
            // 先执行常驻监听，再一次性删除 once 回调，保证同一事件触发期间只消费一次性监听。
            let callbacks = this.events[eventName];
            if (callbacks && callbacks.length > 0) {
                for (let i = 0; i < callbacks.length; i++) {
                    callbacks[i].apply(this, args);
                }
            }
            callbacks = this.onceEvents[eventName];
            if (callbacks && callbacks.length > 0) {
                for (let i = 0; i < callbacks.length; i++) {
                    callbacks[i].apply(this, args);
                }
                delete this.onceEvents[eventName];
            }
        }
    }
});
