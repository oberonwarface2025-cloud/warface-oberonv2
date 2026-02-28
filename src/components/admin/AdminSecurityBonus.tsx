import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Shield, ShieldAlert, ShieldCheck, Loader2, Check, X, RefreshCw, Eye, Globe, Monitor } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface SecurityRecord {
  id: string;
  user_id: string;
  ip_address: string;
  device_fingerprint: string | null;
  user_agent: string | null;
  created_at: string;
}

interface IpRecord {
  id: string;
  ip_address: string;
  status: string;
  reason: string | null;
  admin_notes: string | null;
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
}

interface BlockedBonus {
  id: string;
  user_id: string;
  ip_address: string | null;
  device_fingerprint: string | null;
  is_blocked: boolean;
  block_reason: string | null;
  phone_number: string | null;
  claimed_at: string;
}

const AdminSecurityBonus = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [securityRecords, setSecurityRecords] = useState<SecurityRecord[]>([]);
  const [ipRecords, setIpRecords] = useState<IpRecord[]>([]);
  const [blockedBonuses, setBlockedBonuses] = useState<BlockedBonus[]>([]);
  const [fraudLogs, setFraudLogs] = useState<Array<{ id: string; user_id: string; nick: string; purchase_id: string | null; details: string | null; created_at: string }>>([]);
  const [profilesMap, setProfilesMap] = useState<Map<string, { email: string; nick: string | null }>>(new Map());
  const [reviewDialog, setReviewDialog] = useState<{ open: boolean; record: IpRecord | null; action: string }>({ open: false, record: null, action: "" });
  const [adminNotes, setAdminNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();

    // Realtime subscription for new security records
    const channel = supabase
      .channel('security-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'registration_security' },
        () => {
          fetchData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ip_allowlist' },
        () => {
          fetchData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_registration_bonus' },
        () => {
          fetchData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [secRes, ipRes, blockedRes, fraudRes] = await Promise.all([
        supabase.from("registration_security").select("*").order("created_at", { ascending: false }),
        supabase.from("ip_allowlist").select("*").order("created_at", { ascending: false }),
        supabase.from("user_registration_bonus").select("*").eq("is_blocked", true).order("claimed_at", { ascending: false }),
        supabase.from("bonus_logs").select("*").eq("action", "blocked_nick_used").order("created_at", { ascending: false }),
      ]);

      setSecurityRecords(secRes.data || []);
      setIpRecords(ipRes.data || []);
      setBlockedBonuses(blockedRes.data || []);
      setFraudLogs(fraudRes.data || []);

      // Fetch profiles for all user_ids
      const allUserIds = new Set<string>();
      (secRes.data || []).forEach(r => allUserIds.add(r.user_id));
      (blockedRes.data || []).forEach(r => allUserIds.add(r.user_id));
      (fraudRes.data || []).forEach(r => allUserIds.add(r.user_id));

      if (allUserIds.size > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, email, nick")
          .in("id", Array.from(allUserIds));
        
        const map = new Map<string, { email: string; nick: string | null }>();
        (profiles || []).forEach(p => map.set(p.id, { email: p.email, nick: p.nick }));
        setProfilesMap(map);
      }
    } catch (error) {
      console.error("Error fetching security data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async () => {
    if (!reviewDialog.record) return;
    setSaving(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      // Update IP status
      await supabase
        .from("ip_allowlist")
        .update({
          status: reviewDialog.action,
          admin_notes: adminNotes,
          reviewed_by: user?.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", reviewDialog.record.id);

      // If allowing, unblock bonuses for this IP
      if (reviewDialog.action === "allowed") {
        await supabase
          .from("user_registration_bonus")
          .update({ is_blocked: false, block_reason: null })
          .eq("ip_address", reviewDialog.record.ip_address)
          .eq("is_blocked", true);
      }

      toast({
        title: reviewDialog.action === "allowed" ? "IP Aprovado" : "IP Bloqueado",
        description: `O IP ${reviewDialog.record.ip_address} foi ${reviewDialog.action === "allowed" ? "aprovado" : "bloqueado"}.`,
      });

      setReviewDialog({ open: false, record: null, action: "" });
      setAdminNotes("");
      fetchData();
    } catch (error: any) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const unblockBonus = async (bonus: BlockedBonus) => {
    try {
      await supabase
        .from("user_registration_bonus")
        .update({ is_blocked: false, block_reason: null })
        .eq("id", bonus.id);

      toast({ title: "Desbloqueado", description: "Bônus do usuário foi desbloqueado." });
      fetchData();
    } catch (error: any) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  };

  // Group security records by IP to find duplicates
  const ipGroups = securityRecords.reduce((acc, record) => {
    if (!acc[record.ip_address]) acc[record.ip_address] = [];
    acc[record.ip_address].push(record);
    return acc;
  }, {} as Record<string, SecurityRecord[]>);

  const duplicateIps = Object.entries(ipGroups).filter(([, records]) => records.length > 1);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-muted/50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <Globe className="w-4 h-4 text-primary" />
              <span className="text-sm text-muted-foreground">Registros Totais</span>
            </div>
            <div className="text-2xl font-bold text-foreground">{securityRecords.length}</div>
          </CardContent>
        </Card>
        <Card className="bg-muted/50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <ShieldAlert className="w-4 h-4 text-destructive" />
              <span className="text-sm text-muted-foreground">IPs Duplicados</span>
            </div>
            <div className="text-2xl font-bold text-destructive">{duplicateIps.length}</div>
          </CardContent>
        </Card>
        <Card className="bg-muted/50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <X className="w-4 h-4 text-destructive" />
              <span className="text-sm text-muted-foreground">Bônus Bloqueados</span>
            </div>
            <div className="text-2xl font-bold text-destructive">{blockedBonuses.length}</div>
          </CardContent>
        </Card>
        <Card className="bg-muted/50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <span className="text-sm text-muted-foreground">IPs Aprovados</span>
            </div>
            <div className="text-2xl font-bold text-primary">
              {ipRecords.filter(r => r.status === "allowed").length}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="blocked" className="space-y-4">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="blocked">Bloqueados</TabsTrigger>
            <TabsTrigger value="fraud" className="relative">
              Tentativas de Burla
              {fraudLogs.length > 0 && (
                <Badge variant="destructive" className="ml-1.5 px-1.5 py-0 text-[10px] min-w-[18px] h-[18px]">
                  {fraudLogs.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="ips">Gerenciar IPs</TabsTrigger>
            <TabsTrigger value="logs">Logs de Registro</TabsTrigger>
            <TabsTrigger value="duplicates">IPs Duplicados</TabsTrigger>
          </TabsList>
          <Button variant="outline" size="sm" onClick={fetchData}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
        </div>

        {/* Blocked Bonuses Tab */}
        <TabsContent value="blocked">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-destructive" />
                Bônus Bloqueados
              </CardTitle>
              <CardDescription>Usuários bloqueados por suspeita de multiconta</CardDescription>
            </CardHeader>
            <CardContent>
              {blockedBonuses.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ShieldCheck className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum bônus bloqueado</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuário</TableHead>
                      <TableHead>IP</TableHead>
                      <TableHead>Fingerprint</TableHead>
                      <TableHead>Motivo</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {blockedBonuses.map((bonus) => {
                      const profile = profilesMap.get(bonus.user_id);
                      return (
                        <TableRow key={bonus.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{profile?.nick || "—"}</div>
                              <div className="text-xs text-muted-foreground">{profile?.email || bonus.user_id.slice(0, 8)}</div>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-sm">{bonus.ip_address || "—"}</TableCell>
                          <TableCell className="font-mono text-sm">{bonus.device_fingerprint?.slice(0, 10) || "—"}</TableCell>
                          <TableCell>
                            <Badge variant="destructive" className="text-xs">
                              {bonus.block_reason || "Multiconta"}
                            </Badge>
                          </TableCell>
                          <TableCell>{format(new Date(bonus.claimed_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="outline" size="sm" onClick={() => unblockBonus(bonus)}>
                              <Check className="w-4 h-4 mr-1" />
                              Desbloquear
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Fraud Attempts Tab */}
        <TabsContent value="fraud">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-destructive" />
                Tentativas de Burla de Bônus
              </CardTitle>
              <CardDescription>Usuários que tentaram obter bônus com nick já utilizado por outra conta</CardDescription>
            </CardHeader>
            <CardContent>
              {fraudLogs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ShieldCheck className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhuma tentativa de burla registrada</p>
                </div>
              ) : (
                <Table>
                   <TableHeader>
                     <TableRow>
                       <TableHead>Status</TableHead>
                       <TableHead>Nick Usado</TableHead>
                       <TableHead>Email que Tentou Burlar</TableHead>
                       <TableHead>Detalhes</TableHead>
                       <TableHead>Data</TableHead>
                     </TableRow>
                   </TableHeader>
                   <TableBody>
                     {fraudLogs.map((log) => {
                       const profile = profilesMap.get(log.user_id);
                       return (
                         <TableRow key={log.id} className="bg-destructive/5">
                           <TableCell>
                             <Badge variant="destructive" className="gap-1">
                               <ShieldAlert className="w-3 h-3" />
                               FRAUDE BLOQUEADA
                             </Badge>
                           </TableCell>
                           <TableCell className="font-bold text-destructive">{log.nick}</TableCell>
                           <TableCell>
                             <div className="text-sm font-medium">{profile?.email || log.user_id.slice(0, 8)}</div>
                             <div className="text-xs text-muted-foreground">ID: {log.user_id.slice(0, 8)}...</div>
                           </TableCell>
                           <TableCell>
                             <div className="text-xs max-w-[400px] whitespace-pre-wrap">
                               {log.details}
                             </div>
                           </TableCell>
                           <TableCell>{format(new Date(log.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</TableCell>
                         </TableRow>
                       );
                     })}
                   </TableBody>
                 </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ips">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-primary" />
                Gerenciamento de IPs
              </CardTitle>
              <CardDescription>Aprovação e bloqueio de IPs</CardDescription>
            </CardHeader>
            <CardContent>
              {ipRecords.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum IP registrado para revisão</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>IP</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Motivo</TableHead>
                      <TableHead>Notas Admin</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ipRecords.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="font-mono font-medium">{record.ip_address}</TableCell>
                        <TableCell>
                          <Badge variant={record.status === "allowed" ? "default" : "destructive"}>
                            {record.status === "allowed" ? (
                              <><ShieldCheck className="w-3 h-3 mr-1" /> Aprovado</>
                            ) : (
                              <><ShieldAlert className="w-3 h-3 mr-1" /> Bloqueado</>
                            )}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm max-w-[200px] truncate">{record.reason || "—"}</TableCell>
                        <TableCell className="text-sm max-w-[200px] truncate">{record.admin_notes || "—"}</TableCell>
                        <TableCell>{format(new Date(record.created_at), "dd/MM/yyyy", { locale: ptBR })}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {record.status !== "allowed" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setReviewDialog({ open: true, record, action: "allowed" });
                                  setAdminNotes(record.admin_notes || "");
                                }}
                              >
                                <Check className="w-4 h-4 mr-1" />
                                Aprovar
                              </Button>
                            )}
                            {record.status !== "blocked" && (
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                  setReviewDialog({ open: true, record, action: "blocked" });
                                  setAdminNotes(record.admin_notes || "");
                                }}
                              >
                                <X className="w-4 h-4 mr-1" />
                                Bloquear
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Registration Logs */}
        <TabsContent value="logs">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Monitor className="w-5 h-5 text-primary" />
                Logs de Registro
              </CardTitle>
              <CardDescription>Todos os registros com IP e dispositivo (atualização em tempo real)</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Usuário</TableHead>
                    <TableHead>IP</TableHead>
                    <TableHead>Fingerprint</TableHead>
                    <TableHead>User Agent</TableHead>
                    <TableHead>Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {securityRecords.map((record) => {
                    const profile = profilesMap.get(record.user_id);
                    return (
                      <TableRow key={record.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{profile?.nick || "—"}</div>
                            <div className="text-xs text-muted-foreground">{profile?.email || record.user_id.slice(0, 8)}</div>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-sm">{record.ip_address}</TableCell>
                        <TableCell className="font-mono text-sm">{record.device_fingerprint?.slice(0, 10) || "—"}</TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate">{record.user_agent?.slice(0, 40) || "—"}</TableCell>
                        <TableCell>{format(new Date(record.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Duplicate IPs Tab */}
        <TabsContent value="duplicates">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-destructive" />
                IPs com Múltiplas Contas
              </CardTitle>
              <CardDescription>IPs usados por mais de um usuário</CardDescription>
            </CardHeader>
            <CardContent>
              {duplicateIps.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ShieldCheck className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum IP duplicado encontrado</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {duplicateIps.map(([ip, records]) => (
                    <Card key={ip} className="border-destructive/30">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm font-mono flex items-center gap-2">
                            <Globe className="w-4 h-4 text-destructive" />
                            {ip}
                          </CardTitle>
                          <Badge variant="destructive">{records.length} contas</Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {records.map((record) => {
                            const profile = profilesMap.get(record.user_id);
                            return (
                              <div key={record.id} className="flex items-center justify-between text-sm p-2 rounded bg-muted/50">
                                <div>
                                  <span className="font-medium">{profile?.nick || "—"}</span>
                                  <span className="text-muted-foreground ml-2">{profile?.email || record.user_id.slice(0, 8)}</span>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  {format(new Date(record.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Review Dialog */}
      <Dialog open={reviewDialog.open} onOpenChange={(open) => !open && setReviewDialog({ open: false, record: null, action: "" })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewDialog.action === "allowed" ? "Aprovar IP" : "Bloquear IP"}
            </DialogTitle>
            <DialogDescription>
              IP: <span className="font-mono font-bold">{reviewDialog.record?.ip_address}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Notas do Administrador</label>
              <Textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Motivo da aprovação/bloqueio..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewDialog({ open: false, record: null, action: "" })}>
              Cancelar
            </Button>
            <Button
              variant={reviewDialog.action === "allowed" ? "default" : "destructive"}
              onClick={handleReview}
              disabled={saving}
            >
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {reviewDialog.action === "allowed" ? "Aprovar" : "Bloquear"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminSecurityBonus;
