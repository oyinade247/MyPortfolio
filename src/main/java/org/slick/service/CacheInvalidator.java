package org.slick.service;

import org.slick.config.CacheConfig;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Component
public class CacheInvalidator {

    private final CacheManager cacheManager;

    public CacheInvalidator(CacheManager cacheManager) {
        this.cacheManager = cacheManager;
    }

    /** Clears public caches only after the surrounding transaction commits, so a rollback never clears for nothing. */
    public void evictAfterCommit() {
        Runnable clear = () -> {
            cacheManager.getCache(CacheConfig.PROJECTS).clear();
            cacheManager.getCache(CacheConfig.TAGS).clear();
        };
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    clear.run();
                }
            });
        } else {
            clear.run();
        }
    }
}
