import { useState, useEffect } from "react";
import { supabase } from "../utils/supabase/client";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { API_URL } from "../utils/api-url";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { CheckCircle, XCircle, RefreshCw, Database, Server, Key } from "lucide-react";

export function SupabaseConnectionTest() {
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<{
    clientConfig: { status: string; message: string };
    serverHealth: { status: string; message: string };
    authEndpoint: { status: string; message: string };
    kvStore: { status: string; message: string };
  } | null>(null);

  const runTests = async () => {
    setTesting(true);
    const testResults: any = {
      clientConfig: { status: "pending", message: "" },
      serverHealth: { status: "pending", message: "" },
      authEndpoint: { status: "pending", message: "" },
      kvStore: { status: "pending", message: "" },
    };

    // Test 1: Client Configuration
    try {
      if (!projectId || !publicAnonKey) {
        throw new Error("Missing Supabase credentials");
      }
      testResults.clientConfig = {
        status: "success",
        message: `Project ID: ${projectId.substring(0, 8)}...`,
      };
    } catch (err: any) {
      testResults.clientConfig = {
        status: "error",
        message: err.message,
      };
    }

    // Test 2: Server Health Check
    try {
      const response = await fetch(
        `${API_URL}/health`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );
      const data = await response.json();
      
      if (response.ok && data.status === "ok") {
        testResults.serverHealth = {
          status: "success",
          message: "Server is running",
        };
      } else {
        throw new Error(`Server returned: ${JSON.stringify(data)}`);
      }
    } catch (err: any) {
      testResults.serverHealth = {
        status: "error",
        message: err.message,
      };
    }

    // Test 3: Supabase Auth Endpoint
    try {
      const { data, error } = await supabase.auth.getSession();
      
      testResults.authEndpoint = {
        status: "success",
        message: data.session ? "Active session found" : "No active session (OK)",
      };
    } catch (err: any) {
      testResults.authEndpoint = {
        status: "error",
        message: err.message,
      };
    }

    // Test 4: KV Store (via server)
    try {
      const response = await fetch(
        `${API_URL}/pages`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );
      const data = await response.json();
      
      if (response.ok) {
        testResults.kvStore = {
          status: "success",
          message: `Found ${data.pages?.length || 0} pages`,
        };
      } else {
        throw new Error(`KV store error: ${JSON.stringify(data)}`);
      }
    } catch (err: any) {
      testResults.kvStore = {
        status: "error",
        message: err.message,
      };
    }

    setResults(testResults);
    setTesting(false);
  };

  useEffect(() => {
    runTests();
  }, []);

  const StatusIcon = ({ status }: { status: string }) => {
    if (status === "success") return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (status === "error") return <XCircle className="w-5 h-5 text-red-500" />;
    return <RefreshCw className="w-5 h-5 text-gray-400 animate-spin" />;
  };

  return (
    <div className="min-h-screen bg-[#060606] p-4 flex items-center justify-center">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-6 h-6" />
            Supabase Connection Test
          </CardTitle>
          <CardDescription>
            Testing connectivity to Supabase backend services
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Test Results */}
          {results && (
            <div className="space-y-3">
              {/* Client Config */}
              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <StatusIcon status={results.clientConfig.status} />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Key className="w-4 h-4 text-gray-500" />
                    <h4 className="font-medium">Client Configuration</h4>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    {results.clientConfig.message}
                  </p>
                </div>
              </div>

              {/* Server Health */}
              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <StatusIcon status={results.serverHealth.status} />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Server className="w-4 h-4 text-gray-500" />
                    <h4 className="font-medium">Server Health</h4>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    {results.serverHealth.message}
                  </p>
                </div>
              </div>

              {/* Auth Endpoint */}
              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <StatusIcon status={results.authEndpoint.status} />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Key className="w-4 h-4 text-gray-500" />
                    <h4 className="font-medium">Authentication Endpoint</h4>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    {results.authEndpoint.message}
                  </p>
                </div>
              </div>

              {/* KV Store */}
              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <StatusIcon status={results.kvStore.status} />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-gray-500" />
                    <h4 className="font-medium">Database (KV Store)</h4>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    {results.kvStore.message}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Retest Button */}
          <Button
            onClick={runTests}
            disabled={testing}
            className="w-full"
            variant="outline"
          >
            {testing ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Testing...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Run Tests Again
              </>
            )}
          </Button>

          {/* Additional Info */}
          <div className="text-sm text-gray-500 space-y-1 pt-4 border-t">
            <p>
              <strong>Project ID:</strong> {projectId}
            </p>
            <p>
              <strong>Supabase URL:</strong> https://{projectId}.supabase.co
            </p>
            <p className="text-xs text-gray-400 mt-2">
              💡 Open browser console (F12) for detailed logs
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}