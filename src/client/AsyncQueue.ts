/**
 * 异步队列
 * @param E 队列元素类型
 */
export class AsyncQueue<E> {
    private queue: E[] = [];
    private waiting: ((value: E) => void)[] = [];

    push(element: E): void {
        // 如果有等待的 deque 调用，直接满足它
        if (this.waiting.length > 0) {
            const resolve = this.waiting.shift()!;
            resolve(element);
            return;
        }

        // 否则将元素添加到队列中
        this.queue.push(element);
    }

    deque(): Promise<E> {
        // 如果队列中有元素，立即返回
        if (this.queue.length > 0) {
            return Promise.resolve(this.queue.shift()!);
        }

        // 否则返回一个 Promise，并将 resolve 函数加入等待队列
        return new Promise<E>((resolve) => {
            this.waiting.push(resolve);
        });
    }

    /**
     * 获取当前队列中元素的数量
     */
    get size(): number {
        return this.queue.length;
    }

    /**
     * 获取当前等待的 deque 调用数量
     */
    get waitingCount(): number {
        return this.waiting.length;
    }

    /**
     * 检查队列是否为空
     */
    get isEmpty(): boolean {
        return this.queue.length === 0;
    }
}