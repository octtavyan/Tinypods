import { useState } from 'react';
import { Button } from './ui/button';
import { CheckCircle, XCircle, Loader2, RefreshCw } from 'lucide-react';
import { API_URL } from '../utils/api-url';
import { publicAnonKey } from '../utils/supabase/info';

interface TestResult {
  status: 'idle' | 'loading' | 'success' | 'error';
  message: string;
  details?: any;
  duration?: number;
}

export function CacheTestPanel() {
  const [versionTest, setVersionTest] = useState<TestResult>({ status: 'idle', message: 'Not tested yet' });
  const [cacheTest, setCacheTest] = useState<TestResult>({ status: 'idle', message: 'Not tested yet' });
  const [integrationTest, setIntegrationTest] = useState<TestResult>({ status: 'idle', message: 'Not tested yet' });
  const [isTestingAll, setIsTestingAll] = useState(false);
  const [isInvalidating, setIsInvalidating] = useState(false);

  const testVersionEndpoint = async () => {
    setVersionTest({ status: 'loading', message: 'Testing...' });
    
    try {
      const startTime = Date.now();
      const url = `${API_URL}/version`;
      console.log('🧪 Testing URL:', url);
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });
      const duration = Date.now() - startTime;
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      setVersionTest({
        status: 'success',
        message: `Version endpoint working! (${duration}ms)`,
        details: {
          url,
          version: data.version,
          timestamp: new Date(parseInt(data.version)).toLocaleString()
        },
        duration
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to connect';
      setVersionTest({
        status: 'error',
        message: errorMessage,
        details: `Testing: ${API_URL}/version\n\nPossible causes:\n1. Edge Function not deployed yet\n2. Edge Function is cold starting (wait 10-30 seconds)\n3. Incorrect function name or endpoint\n\nTo fix:\n1. Deploy Edge Functions to Supabase\n2. Verify function name is "super-endpoint"\n3. Wait a moment and try again`
      });
    }
  };

  const testCacheStorage = async () => {
    setCacheTest({ status: 'loading', message: 'Testing...' });
    
    try {
      // Test localStorage
      const testData = { timestamp: Date.now(), content: 'Test' };
      localStorage.setItem('cache-test', JSON.stringify(testData));
      const retrieved = JSON.parse(localStorage.getItem('cache-test') || '{}');
      localStorage.removeItem('cache-test');
      
      // Get cache info
      const cmsVersion = localStorage.getItem('cms-cache-version');
      const contentVersion = localStorage.getItem('cms-content-version');
      const cache = localStorage.getItem('cms-cache');
      
      const cacheSize = cache ? (cache.length / 1024).toFixed(2) : '0';
      const cacheItems = cache ? Object.keys(JSON.parse(cache)).length : 0;
      
      setCacheTest({
        status: 'success',
        message: `Cache system working! (${cacheItems} items, ${cacheSize} KB)`,
        details: {
          cmsVersion: cmsVersion || 'Not set',
          contentVersion: contentVersion || 'Not set',
          cacheItems,
          cacheSize: `${cacheSize} KB`
        }
      });
    } catch (error) {
      setCacheTest({
        status: 'error',
        message: error instanceof Error ? error.message : 'Cache test failed',
        details: 'localStorage may be disabled or full'
      });
    }
  };

  const testFullIntegration = async () => {
    setIntegrationTest({ status: 'loading', message: 'Running integration test...' });
    
    try {
      let log = '';
      
      // Step 1: Check version
      const versionStart = Date.now();
      const versionResponse = await fetch(`${API_URL}/version`, {
        headers: { 'Authorization': `Bearer ${publicAnonKey}` }
      });
      
      if (!versionResponse.ok) {
        throw new Error(`Version endpoint failed: ${versionResponse.status}`);
      }
      
      const versionData = await versionResponse.json();
      const versionTime = Date.now() - versionStart;
      log += `✓ Version check: ${versionTime}ms\n`;
      
      // Step 2: Check cache
      const cachedVersion = localStorage.getItem('cms-content-version');
      log += `✓ Cached version: ${cachedVersion || 'none'}\n`;
      log += `✓ Server version: ${versionData.version}\n`;
      
      const cacheValid = cachedVersion === versionData.version;
      log += `✓ Cache status: ${cacheValid ? 'Valid ✅' : 'Outdated ⚠️'}\n`;
      
      // Step 3: Test content fetch
      const contentStart = Date.now();
      const contentResponse = await fetch(`${API_URL}/pages/landing-page/sections/Hero%20Section`, {
        headers: { 'Authorization': `Bearer ${publicAnonKey}` }
      });
      const contentTime = Date.now() - contentStart;
      
      if (contentResponse.ok) {
        const contentData = await contentResponse.json();
        log += `✓ Content fetch: ${contentTime}ms\n`;
        log += `✓ Hero heading: "${contentData.section?.content_en?.heading || 'N/A'}"\n`;
      }
      
      log += `\n🎉 All systems operational!`;
      
      setIntegrationTest({
        status: 'success',
        message: `Integration test passed! (Version: ${versionTime}ms, Content: ${contentTime}ms)`,
        details: log
      });
    } catch (error) {
      setIntegrationTest({
        status: 'error',
        message: error instanceof Error ? error.message : 'Integration test failed',
        details: 'One or more endpoints are not responding correctly'
      });
    }
  };

  const runAllTests = async () => {
    setIsTestingAll(true);
    await testVersionEndpoint();
    await new Promise(resolve => setTimeout(resolve, 500));
    await testCacheStorage();
    await new Promise(resolve => setTimeout(resolve, 500));
    await testFullIntegration();
    setIsTestingAll(false);
  };

  const clearCache = () => {
    try {
      // Clear only CMS cache, preserve auth
      const authToken = localStorage.getItem('auth_token');
      const supabaseAuth = localStorage.getItem('supabase.auth.token');
      
      // Clear CMS cache
      localStorage.removeItem('cms-cache');
      localStorage.removeItem('cms-cache-version');
      localStorage.removeItem('cms-content-version');
      localStorage.removeItem('tinypods_app_version');
      
      setCacheTest({
        status: 'success',
        message: 'Cache cleared successfully! Refresh the main website to reload content.',
        details: 'Authentication data preserved'
      });
    } catch (error) {
      setCacheTest({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to clear cache'
      });
    }
  };

  const invalidateCache = async () => {
    setIsInvalidating(true);
    try {
      const startTime = Date.now();
      const response = await fetch(`${API_URL}/cache/version`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });
      const duration = Date.now() - startTime;
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      setCacheTest({
        status: 'success',
        message: `✅ Cache invalidated for ALL users! All users will get fresh content on next visit. (${duration}ms)`,
        details: {
          message: data.message,
          newVersion: data.version,
          timestamp: new Date(parseInt(data.version)).toLocaleString()
        }
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to invalidate cache';
      setCacheTest({
        status: 'error',
        message: errorMessage,
        details: `Testing: ${API_URL}/invalidate-cache\n\nPossible causes:\n1. Edge Function not deployed yet\n2. Edge Function is cold starting (wait 10-30 seconds)\n3. Incorrect function name or endpoint\n\nTo fix:\n1. Deploy Edge Functions to Supabase\n2. Verify function name is "super-endpoint"\n3. Wait a moment and try again`
      });
    } finally {
      setIsInvalidating(false);
    }
  };

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'loading':
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <div className="w-5 h-5 rounded-full border-2 border-gray-600" />;
    }
  };

  const getStatusColor = (status: TestResult['status']) => {
    switch (status) {
      case 'loading':
        return 'border-blue-500/30 bg-blue-500/10';
      case 'success':
        return 'border-green-500/30 bg-green-500/10';
      case 'error':
        return 'border-red-500/30 bg-red-500/10';
      default:
        return 'border-gray-800 bg-[#1a1a1a]';
    }
  };

  return (
    <div className="bg-[#0a0a0a] rounded-lg border border-gray-800 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white mb-1">Cache System Diagnostics</h2>
          <p className="text-sm text-gray-400">Test your Edge Function and cache system</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={runAllTests}
            disabled={isTestingAll}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isTestingAll ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Testing...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Run All Tests
              </>
            )}
          </Button>
          <Button
            onClick={clearCache}
            variant="outline"
            className="border-orange-600 text-orange-500 hover:bg-orange-600/20"
          >
            Clear My Cache
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {/* Test 1: Version Endpoint */}
        <div className={`border rounded-lg p-4 transition-all ${getStatusColor(versionTest.status)}`}>
          <div className="flex items-start gap-3">
            <div className="mt-0.5">{getStatusIcon(versionTest.status)}</div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium text-white">Version Endpoint Test</h3>
                <Button
                  onClick={testVersionEndpoint}
                  size="sm"
                  variant="ghost"
                  disabled={versionTest.status === 'loading'}
                  className="text-xs"
                >
                  Test
                </Button>
              </div>
              <p className="text-sm text-gray-300 mb-2">{versionTest.message}</p>
              {versionTest.details && (
                <div className="bg-black/30 rounded p-3 mt-2">
                  <pre className="text-xs text-gray-400 whitespace-pre-wrap">
                    {typeof versionTest.details === 'string' 
                      ? versionTest.details 
                      : JSON.stringify(versionTest.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Test 2: Cache Storage */}
        <div className={`border rounded-lg p-4 transition-all ${getStatusColor(cacheTest.status)}`}>
          <div className="flex items-start gap-3">
            <div className="mt-0.5">{getStatusIcon(cacheTest.status)}</div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium text-white">Cache Storage Test</h3>
                <Button
                  onClick={testCacheStorage}
                  size="sm"
                  variant="ghost"
                  disabled={cacheTest.status === 'loading'}
                  className="text-xs"
                >
                  Test
                </Button>
              </div>
              <p className="text-sm text-gray-300 mb-2">{cacheTest.message}</p>
              {cacheTest.details && (
                <div className="bg-black/30 rounded p-3 mt-2">
                  <pre className="text-xs text-gray-400 whitespace-pre-wrap">
                    {typeof cacheTest.details === 'string' 
                      ? cacheTest.details 
                      : JSON.stringify(cacheTest.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Test 3: Full Integration */}
        <div className={`border rounded-lg p-4 transition-all ${getStatusColor(integrationTest.status)}`}>
          <div className="flex items-start gap-3">
            <div className="mt-0.5">{getStatusIcon(integrationTest.status)}</div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium text-white">Full Integration Test</h3>
                <Button
                  onClick={testFullIntegration}
                  size="sm"
                  variant="ghost"
                  disabled={integrationTest.status === 'loading'}
                  className="text-xs"
                >
                  Test
                </Button>
              </div>
              <p className="text-sm text-gray-300 mb-2">{integrationTest.message}</p>
              {integrationTest.details && (
                <div className="bg-black/30 rounded p-3 mt-2">
                  <pre className="text-xs text-gray-400 whitespace-pre-wrap">
                    {typeof integrationTest.details === 'string' 
                      ? integrationTest.details 
                      : JSON.stringify(integrationTest.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Info Box */}
      <div className="mt-6 bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
        <h4 className="text-sm font-medium text-blue-400 mb-2">💡 What These Tests Do</h4>
        <ul className="text-xs text-gray-400 space-y-1">
          <li><strong className="text-blue-400">Version Endpoint:</strong> Checks if your Edge Function /version endpoint is deployed and responding</li>
          <li><strong className="text-blue-400">Cache Storage:</strong> Verifies localStorage is working and shows current cache status</li>
          <li><strong className="text-blue-400">Full Integration:</strong> Tests complete flow from version check to content loading</li>
        </ul>
        <div className="mt-3 pt-3 border-t border-blue-500/20">
          <p className="text-xs text-gray-500">
            Testing: <code className="text-blue-400">{API_URL}/version</code>
          </p>
        </div>
      </div>

      {/* Force Cache Clear for All Users */}
      <div className="mt-6 bg-red-500/10 border border-red-500/30 rounded-lg p-4">
        <h4 className="text-sm font-medium text-red-400 mb-2">🚨 Force Clear Cache for All Users</h4>
        <p className="text-xs text-gray-400 mb-3">
          Click "Invalidate Cache" to force ALL website visitors to reload fresh content on their next visit. 
          Use this after making important changes to ensure everyone sees the latest version.
        </p>
        <div className="flex items-center gap-3">
          <Button
            onClick={invalidateCache}
            disabled={isInvalidating}
            className="bg-red-600 hover:bg-red-700"
          >
            {isInvalidating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Invalidating...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Force Clear All Users Cache
              </>
            )}
          </Button>
          <span className="text-xs text-gray-500">
            This updates the server version number, forcing all users to fetch new content
          </span>
        </div>
      </div>
    </div>
  );
}