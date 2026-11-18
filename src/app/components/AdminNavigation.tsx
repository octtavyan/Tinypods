import { Button } from "./ui/button";
import { LogOut, RefreshCw, Mail, Home, Flame, Settings } from "lucide-react";
import { getAppVersion } from "../utils/cache-version";
import svgPaths from "../imports/svg-8jsx2fn4su";

const Logo = () => (
  <div className="h-[50px] relative w-[126px] sm:h-[60px] sm:w-[151px]">
    <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 233 93">
      <g clipPath="url(#clip0_10_2435)">
        <g>
          <path d={svgPaths.p31936080} fill="#FFFFFF" />
          <path d={svgPaths.p1d3a04c0} fill="#FFFFFF" />
          <path d={svgPaths.p68d0300} fill="#FFFFFF" />
          <path d={svgPaths.p1fa1a100} fill="#FFFFFF" />
          <path d={svgPaths.p2ef36800} fill="#FFFFFF" />
          <path d={svgPaths.p14d30180} fill="#FFFFFF" />
          <path d={svgPaths.p99c4c00} fill="#FFFFFF" />
          <path d={svgPaths.p36d0eb00} fill="#FFFFFF" />
        </g>
        <g>
          <path d={svgPaths.p22734bf0} fill="#FE4747" />
          <path d={svgPaths.p35883800} fill="#FE4747" />
          <path d={svgPaths.p2c3d0800} fill="#FE4747" />
        </g>
      </g>
      <defs>
        <clipPath id="clip0_10_2435">
          <rect fill="white" height="92.1439" width="232.485" />
        </clipPath>
      </defs>
    </svg>
  </div>
);

interface AdminNavigationProps {
  onViewWebsite: () => void;
  onViewDashboard: () => void;
  onViewLeads: () => void;
  onViewSettings?: () => void;
  onRefresh: () => void;
  onLogout: () => void;
  onClearCache?: () => void;
  newLeadsCount?: number;
  isRefreshing?: boolean;
  activeView?: 'dashboard' | 'leads' | 'settings';
}

export function AdminNavigation({
  onViewWebsite,
  onViewDashboard,
  onViewLeads,
  onViewSettings,
  onRefresh,
  onLogout,
  onClearCache,
  newLeadsCount = 0,
  isRefreshing = false,
  activeView
}: AdminNavigationProps) {
  return (
    <div className="flex items-center justify-between mb-8 gap-4">
      <button 
        onClick={onViewWebsite}
        className="transition-opacity hover:opacity-80 cursor-pointer flex-shrink-0"
        title="Go to Website"
      >
        <Logo />
      </button>

      <div className="flex gap-2 flex-wrap justify-end">
        <Button 
          onClick={onViewDashboard} 
          variant="outline" 
          size="icon" 
          title="CMS Dashboard"
          className={activeView === 'dashboard' ? 'border-[#FE4747] border-2 bg-[#FE4747]/10' : ''}
        >
          <Home className={`size-4 ${activeView === 'dashboard' ? 'text-[#FE4747]' : ''}`} />
        </Button>
        <Button 
          onClick={onViewLeads} 
          variant="outline" 
          size="icon" 
          className={`relative ${activeView === 'leads' ? 'border-[#FE4747] border-2 bg-[#FE4747]/10' : ''}`}
          title="Leads"
        >
          <Mail className={`size-4 ${activeView === 'leads' ? 'text-[#FE4747]' : ''}`} />
          {newLeadsCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
              {newLeadsCount}
            </span>
          )}
        </Button>
        {onViewSettings && (
          <Button 
            onClick={onViewSettings} 
            variant="outline" 
            size="icon" 
            title="Site Settings"
            className={activeView === 'settings' ? 'border-[#FE4747] border-2 bg-[#FE4747]/10' : ''}
          >
            <Settings className={`size-4 ${activeView === 'settings' ? 'text-[#FE4747]' : ''}`} />
          </Button>
        )}
        <Button 
          onClick={onRefresh} 
          variant="outline" 
          size="icon" 
          disabled={isRefreshing} 
          title="Refresh"
        >
          <RefreshCw className={`size-4 ${isRefreshing ? 'animate-spin' : ''}`} />
        </Button>
        {onClearCache && (
          <Button 
            onClick={onClearCache} 
            variant="outline" 
            size="icon" 
            title="Force Clear Cache for All Users"
            className="bg-orange-600/20 border-orange-600 hover:bg-orange-600/30"
          >
            <Flame className="size-4 text-orange-500" />
          </Button>
        )}
        <Button onClick={onLogout} variant="outline" size="icon" title="Logout">
          <LogOut className="size-4" />
        </Button>
      </div>
    </div>
  );
}