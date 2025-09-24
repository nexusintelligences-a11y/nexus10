import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const demoBookingSchema = z.object({
  name: z.string().min(2, "Nome é obrigatório"),
  email: z.string().email("Email deve ter formato válido"),
  phone: z.string().regex(
    /^(?:\+55\s?)?(?:\(?[1-9]{2}\)?\s?)?(?:9\d{4}[\-\s]?\d{4}|\d{4}[\-\s]?\d{4})$/,
    "Telefone deve ter formato brasileiro válido (ex: (11) 99999-9999)"
  ),
  company: z.string().min(2, "Nome da empresa é obrigatório"),
  demoDate: z.string().min(1, "Selecione uma data para o demo"),
  timeSlot: z.string().min(1, "Selecione um horário"),
  notes: z.string().optional(),
});

type DemoBookingForm = z.infer<typeof demoBookingSchema>;

interface DemoBookingProps {
  leadId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
  className?: string;
}

export default function DemoBookingForm({ leadId, onSuccess, onCancel, className }: DemoBookingProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const form = useForm<DemoBookingForm>({
    resolver: zodResolver(demoBookingSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      company: "",
      demoDate: "",
      timeSlot: "",
      notes: "",
    },
  });

  // Available time slots
  const timeSlots = [
    { value: "09:00", label: "09:00 - 09:30" },
    { value: "10:00", label: "10:00 - 10:30" },
    { value: "11:00", label: "11:00 - 11:30" },
    { value: "14:00", label: "14:00 - 14:30" },
    { value: "15:00", label: "15:00 - 15:30" },
    { value: "16:00", label: "16:00 - 16:30" },
    { value: "17:00", label: "17:00 - 17:30" },
  ];


  // Get available dates (next 30 days, excluding weekends)
  const getAvailableDates = () => {
    const dates = [];
    const today = new Date();
    
    for (let i = 1; i <= 30; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      
      // Skip weekends (0 = Sunday, 6 = Saturday)
      const dayOfWeek = date.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        dates.push({
          value: format(date, 'yyyy-MM-dd'),
          label: format(date, "EEEE, dd 'de' MMMM", { locale: ptBR })
        });
      }
    }
    
    return dates;
  };
  
  const availableDates = getAvailableDates();

  const onSubmit = async (data: DemoBookingForm) => {
    setIsSubmitting(true);
    try {
      // Combine date and time into scheduled timestamp
      const [hours, minutes] = data.timeSlot.split(':').map(Number);
      const scheduledDate = new Date(data.demoDate + 'T00:00:00');
      scheduledDate.setHours(hours, minutes, 0, 0);

      // Set default demo type
      const tipoReuniao = 'demo';
      const duracao = 30;

      // Prepare data for reuniao-prospecto endpoint
      const reuniaoData = {
        leadId: leadId || null,
        tipoReuniao: tipoReuniao,
        dataAgendada: scheduledDate.toISOString(),
        duracao: duracao,
        plataforma: "Google Meet", // Default platform
        nomeProspecto: data.name,
        emailProspecto: data.email,
        telefoneProspecto: data.phone,
        cargoProspecto: "Não informado", // Not collected in demo form
        empresaProspecto: data.company,
        objetivoReuniao: 'Demonstração da Secretária IA',
        pontosDiscussao: [
          "Apresentação da plataforma",
          "Configuração personalizada",
          "ROI específico para o negócio",
          "Integração com WhatsApp Business"
        ],
        notasPreparacao: data.notes || "Demo agendado via formulário web"
      };

      await apiRequest("POST", "/api/reuniao-prospecto", reuniaoData);

      toast({
        title: "Demo agendado com sucesso!",
        description: `Seu demo foi agendado para ${format(scheduledDate, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}. Você receberá um email de confirmação em breve.`,
      });

      // Reset form
      form.reset();
      
      // Call success callback
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      const message = error?.response?.data?.message || error.message || "Erro desconhecido";
      toast({
        title: "Erro ao agendar demo",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className={cn("w-full max-w-2xl mx-auto", className)}>
      <CardHeader>
        <CardTitle className="text-2xl text-center" data-testid="demo-booking-title">
          <i className="fas fa-calendar-plus text-primary mr-2"></i>
          Agendar Demonstração Personalizada
        </CardTitle>
        <p className="text-center text-muted-foreground">
          Escolha o melhor horário para ver a Secretária IA funcionando no seu negócio
        </p>
      </CardHeader>
      
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Contact Information */}
            {!leadId && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome completo *</FormLabel>
                      <FormControl>
                        <Input placeholder="Seu nome" {...field} data-testid="input-demo-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="company"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Empresa *</FormLabel>
                      <FormControl>
                        <Input placeholder="Nome da empresa" {...field} data-testid="input-demo-company" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email *</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="seu@email.com" {...field} data-testid="input-demo-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>WhatsApp *</FormLabel>
                      <FormControl>
                        <Input placeholder="(11) 99999-9999" {...field} data-testid="input-demo-phone" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {/* Date and Time Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="demoDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data da Demonstração *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-demo-date">
                          <SelectValue placeholder="Selecione uma data" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {availableDates.map((date) => (
                          <SelectItem key={date.value} value={date.value}>
                            {date.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="timeSlot"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Horário *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-demo-time">
                          <SelectValue placeholder="Selecione um horário" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {timeSlots.map((slot) => (
                          <SelectItem key={slot.value} value={slot.value}>
                            {slot.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Additional Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observações (opcional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Alguma informação específica sobre seu negócio ou dúvidas que gostaria de esclarecer..."
                      className="resize-none"
                      {...field}
                      data-testid="textarea-demo-notes"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Action Buttons */}
            <div className="flex justify-between gap-4">
              {onCancel && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCancel}
                  disabled={isSubmitting}
                  data-testid="button-cancel-demo"
                >
                  Cancelar
                </Button>
              )}
              
              <Button
                type="submit"
                className="flex-1 bg-primary hover:bg-primary/90"
                disabled={isSubmitting}
                data-testid="button-schedule-demo"
              >
                {isSubmitting ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Agendando...
                  </>
                ) : (
                  <>
                    <i className="fas fa-calendar-check mr-2"></i>
                    Agendar Demonstração
                  </>
                )}
              </Button>
            </div>

            {/* Help Text */}
            <div className="bg-muted/30 border border-border rounded-lg p-4 text-center">
              <p className="text-sm text-muted-foreground">
                <i className="fas fa-info-circle mr-1 text-primary"></i>
                Você receberá um email de confirmação com o link da reunião. 
                Também entraremos em contato via WhatsApp para confirmar o agendamento.
              </p>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}