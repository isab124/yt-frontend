import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Download, ArrowBigRight, Plus, Trash2, X, Youtube, Loader2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

type LinkStatus = 'pending' | 'downloading' | 'success' | 'failed' | 'downloadReady' | 'processing';

interface VideoFormat {
  formatId: string;
  resolution: string;
  size: string;
}

interface VideoLink {
  id: string;
  url: string;
  status: LinkStatus;
  metaLink?: VideoFormat[];
  selectedFormat?: string;
}

const YoutubeDownloader: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [videoLinks, setVideoLinks] = useState<VideoLink[]>([]);
  const [actionAllButtonObject,setActionAllButtonObject] = useState<{key:number,value:string}>({
    key : 1,
    value : 'Continue All'
  });
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const generateId = () => Math.random().toString(36).substring(2, 11);

  const validateYouTubeUrl = (url: string): boolean => {
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/;
    return youtubeRegex.test(url.trim());
  };

  const addLinks = () => {
    if (!inputText.trim()) {
      toast({
        title: "No links provided",
        description: "Please enter YouTube links to add.",
        variant: "destructive",
      });
      return;
    }

    const links = inputText
      .split('\n')
      .map(link => link.trim())
      .filter(link => link.length > 0);

    const validLinks: VideoLink[] = [];
    const invalidLinks: string[] = [];

    links.forEach(link => {
      if (validateYouTubeUrl(link)) {
        // Check if link already exists
        const exists = videoLinks.some(existingLink => existingLink.url === link);
        if (!exists) {
          validLinks.push({
            id: generateId(),
            url: link,
            status: 'pending'
          });
        }
      } else {
        invalidLinks.push(link);
      }
    });

    if (validLinks.length > 0) {
      setVideoLinks(prev => [...prev, ...validLinks]);
      setInputText('');
      toast({
        title: "Links added",
        description: `Added ${validLinks.length} valid YouTube link(s).`,
      });
    }

    if (invalidLinks.length > 0) {
      toast({
        title: "Invalid links detected",
        description: `${invalidLinks.length} invalid link(s) were skipped.`,
        variant: "destructive",
      });
    }

    if (validLinks.length === 0 && invalidLinks.length === 0) {
      toast({
        title: "No new links",
        description: "All links are already in the list.",
        variant: "destructive",
      });
    }
  };

  const removeLink = (id: string) => {
    setVideoLinks(prev => prev.filter(link => link.id !== id));
  };

  const clearAll = () => {
    setVideoLinks([]);
    setInputText('');
    toast({
      title: "List cleared",
      description: "All links have been removed.",
    });
  };

  const updateLinkStatus = (id: string, status: LinkStatus) => {
    setVideoLinks(prev =>
      prev.map(link =>
        link.id === id ? { ...link, status } : link
      )
    );
  };

  const updateSelectedFormat = (linkId: string, formatId: string) => {
    console.log(formatId, 'format');

    setVideoLinks(prev =>
      prev.map(link =>
        link.id === linkId ? { ...link, selectedFormat: formatId } : link
      )
    );
  };

  const downloadSingle = async (linkId: string, url: string) => {
    setIsDownloading(true)
    const link = videoLinks.find(vLink => vLink.id === linkId);
    let statusTpUpdate : LinkStatus = 'processing'
    const isDownloadReady = ['downloadReady','success'].includes(link.status)  ;
    if(isDownloadReady){
      statusTpUpdate = 'downloading'
    }
    updateLinkStatus(linkId, statusTpUpdate);

    if (!link) return;

    const apiRequestLink = isDownloadReady ? 'download-video' : 'get-meta-link';
    const requestBody = isDownloadReady
      ? {linkItems:[{ link: url, formatId: link.selectedFormat }]}
      : { links: [url] };

    try {
      const response = await fetch(`https://git-backend-l35j.onrender.com/api/${apiRequestLink}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error('Download request failed');
      }
      setIsDownloading(false)
      if (isDownloadReady) {
        

        
// Download comes directly as a file (no JSON), so handle it:
const blob = await response.blob();
const contentDisposition = response.headers.get("Content-Disposition");
const filenameMatch = contentDisposition?.match(/filename="?(.+)"?/);
const filename = filenameMatch ? filenameMatch[1] : "downloaded.mp4";

// Create download link
const url = window.URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = filename;
document.body.appendChild(a);
a.click();
a.remove();
window.URL.revokeObjectURL(url);

        updateLinkStatus(linkId, 'success');
       
        toast({
          title: "Download completed",
          description: "Your video has been downloaded successfully.",
        });
      } else {
        
      const result = await response.json();
        // Handle metadata retrieval
        setVideoLinks(prev => prev.map(link =>
          link.id === linkId
            ? { ...link, metaLink: result.data[0], status: 'downloadReady' }
            : link
        ));
        toast({
          title: "Metadata retrieved",
          description: "Select quality and click download to proceed.",
        });
      }

    } catch (error) {
      console.log(error,'cc');
      
      updateLinkStatus(linkId, 'failed');
      setIsDownloading(false)
      toast({
        title: "Download failed",
        description: "There was an error processing your download request.",
        variant: "destructive",
      });
    }
    
  };

  const multipleRequestBody = () =>{
    return videoLinks.map(link=>{
      if(!link.selectedFormat && actionAllButtonObject['key'] == 2) return null;
      return (actionAllButtonObject['key'] == 2 ?
        { link: link.url, formatId: link.selectedFormat }
        :link.url) 
    })
  }
  const downloadAll = async () => {
    if (videoLinks.length === 0) {
      toast({
        title: "No links to download",
        description: "Please add some YouTube links first.",
        variant: "destructive",
      });
      return;
    }
    setIsDownloading(true);
    if(actionAllButtonObject['key'] == 2){
    
      
      const sizeError = multipleRequestBody().filter(link => link == null);
      if(sizeError.length > 0){
         toast({
          title: "Download failed",
          description: "Please select size for all videos, for download all or go with single",
          variant: "destructive",
        });
        setIsDownloading(false);
        return false;
      }
    }
    const apiRequestLink = actionAllButtonObject['key'] == 2 ? 'download-video' : 'get-meta-link';
    const requestBody = actionAllButtonObject['key'] == 2
      ? {linkItems:multipleRequestBody()}
      : { links: multipleRequestBody() };
    // Set all links to downloading status
    videoLinks.forEach(link => {
      let updateStatusValue:LinkStatus = 'processing'
      if(actionAllButtonObject['key']==2){
        updateStatusValue = 'downloading'
      }
      updateLinkStatus(link.id, updateStatusValue);
    });
    
    try {
      const response = await fetch(`https://git-backend-l35j.onrender.com/api/${apiRequestLink}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error('Download request failed');
      }

      if (actionAllButtonObject['key'] == 2) {
        // Handle actual download completion - download the file
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        
        // Get filename from Content-Disposition header or use default
        const contentDisposition = response.headers.get('Content-Disposition');
        let filename = 'downloads.zip';
        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename="(.+)"/);
          if (filenameMatch) {
            filename = filenameMatch[1];
          }
        }
        
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        // Update all links to success
        setVideoLinks(prev =>
          prev.map(linkItem => ({ ...linkItem, status: 'success' as LinkStatus }))
        );
      } else {
        const result = await response.json();
        setActionAllButtonObject({
          key : 2,
          value : 'Download All'
        });
        // Update all links with their metadata
        setVideoLinks(prev =>
          prev.map((linkItem, index) =>
            linkItem.status === 'processing'
              ? { ...linkItem, metaLink: result.data[index], status: 'downloadReady' as LinkStatus }
              : linkItem
          )
        );
      }

      toast({
        title: "Download initiated",
        description: "Your downloads have been started successfully.",
      });

    } catch (error) {
      // Set all downloading links to failed
      videoLinks.forEach(link => {
        if (['processing','pending'].includes(link.status) ) {
          updateLinkStatus(link.id, 'failed');
        }
      });

      toast({
        title: "Download failed",
        description: "There was an error processing your download request.",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const getStatusBadge = (status: LinkStatus) => {
    switch (status) {
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'downloading':
        return (
          <Badge className="bg-warning text-warning-foreground">
            <Loader2 className="w-3 h-3 mr-1 animate-spin" />
            Downloading
          </Badge>
        );
      case 'processing':
        return (<Badge className="bg-warning text-warning-foreground">
          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
          Processing
        </Badge>)
      case 'downloadReady':
        return <Badge className="bg-blue-500 text-white">Ready to Download</Badge>;
      case 'success':
        return <Badge className="bg-success text-success-foreground">Success</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const truncateUrl = (url: string, maxLength: number = 50) => {
    return url.length > maxLength ? `${url.substring(0, maxLength)}...` : url;
  };

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <Card className="border-2 border-primary/20">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center gap-3 mb-2">
              <Youtube className="w-8 h-8 text-primary" />
              <CardTitle className="text-3xl font-bold text-foreground">
                YouTube Downloader
              </CardTitle>
            </div>
            <p className="text-muted-foreground">
              Paste YouTube links below and download them all at once
            </p>
          </CardHeader>
        </Card>

        {/* Input Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Add YouTube Links
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="Paste YouTube links here (one per line)&#10;https://www.youtube.com/watch?v=example1&#10;https://youtu.be/example2"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="min-h-[120px] resize-none"
            />
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={addLinks}
                className="flex-1 sm:flex-none"
                disabled={!inputText.trim()}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Links
              </Button>
              {videoLinks.length > 0 && (
                <Button
                  variant="outline"
                  onClick={clearAll}
                  className="flex-1 sm:flex-none"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear All
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Links List */}
        {videoLinks.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Youtube className="w-5 h-5" />
                  Video Links ({videoLinks.length})
                </CardTitle>
                <Button
                  onClick={downloadAll}
                  disabled={isDownloading}
                  className="bg-primary hover:bg-primary/90"
                >
                  {actionAllButtonObject['value']}
                  {isDownloading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    actionAllButtonObject['key'] == 1 ?
                    <ArrowBigRight className="w-4 h-4 mr-2" /> :
                    <Download className="w-3 h-3"/>
                  )}

                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {videoLinks.map((link) => (
                  <div
                    key={link.id}
                    className="flex items-center justify-between p-3 border rounded-lg bg-card hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0 mr-3">
                      <p className="text-sm font-medium text-foreground truncate">
                        {truncateUrl(link.url)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {link.url}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(link.status)}
                      {link.metaLink ? (
                        <Select
                          value={link.selectedFormat || ""}
                          onValueChange={(value) => updateSelectedFormat(link.id, value)}
                        >
                          <SelectTrigger className="w-48">
                            <SelectValue placeholder="Select Quality/Size" />
                          </SelectTrigger>
                          <SelectContent>
                            {link.metaLink.map((item, index) => (
                              <SelectItem key={index} value={item.formatId}>
                                {`${item.resolution}/${item.size}`}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : null}

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadSingle(link.id, link.url)}
                        disabled={link.status === 'downloading'}
                        className="h-8 px-2 hover:bg-primary/10 hover:text-primary"
                      >
                        {link.status === 'downloading' ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : ['success','downloadReady'].includes(link.status)  ? (<Download className="w-3 h-3" />) :
                          (
                            <ArrowBigRight className="w-3 h-3" />
                          )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeLink(link.id)}
                        disabled={link.status === 'downloading'}
                        className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {videoLinks.length === 0 && (
          <Card className="border-dashed border-2">
            <CardContent className="text-center py-12">
              <Youtube className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No videos added yet
              </h3>
              <p className="text-muted-foreground">
                Add some YouTube links above to get started
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default YoutubeDownloader;