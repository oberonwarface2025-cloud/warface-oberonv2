import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Wifi, User, Clock } from "lucide-react";
import { useOnlineUsers } from "@/hooks/useOnlineUsers";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import AdminOnlineStats from "./AdminOnlineStats";

const AdminOnlineUsers = () => {
  const onlineUsers = useOnlineUsers();

  return (
    <div className="space-y-6">
      {/* Online Users Stats Chart */}
      <AdminOnlineStats />
      
      {/* Current Online Users */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wifi className="w-5 h-5 text-cyan-500 animate-pulse" />
            Usuários Online em Tempo Real
            <Badge variant="secondary" className="ml-2 bg-cyan-500/20 text-cyan-500">
              {onlineUsers.length} online
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {onlineUsers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <User className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>Nenhum usuário online no momento</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Nick</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Online há</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {onlineUsers.map((user, index) => (
                  <TableRow key={user.odwBk + index}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-green-500 text-sm font-medium">Online</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      {user.odwBkNick || (
                        <span className="text-muted-foreground italic">Sem nick</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.odwBkEmail}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-muted-foreground text-sm">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(user.odwBkAt), {
                          addSuffix: false,
                          locale: ptBR,
                        })}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminOnlineUsers;
